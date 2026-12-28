import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import request from "supertest";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { DEMO_LOGINS, seed } from "../prisma/seed.js";
import { createApp } from "../src/app.js";
import { tableToken } from "../src/auth.js";
import { prisma } from "../src/db.js";
import { resetLoginFailures } from "../src/routes/auth.js";

import { availabilityLockKey } from "../src/services/availability.js";


const app = createApp();
let outletId: string;
let otherOutletId: string;
const ids: Record<string, string> = {}; // menu item id by code
const tokens: Record<string, string> = {};

async function login(l: { loginId: string; secret: string }) {
  const res = await request(app).post("/api/v1/auth/login").send({ loginId: l.loginId, password: l.secret });
  expect(res.status).toBe(200);
  return res.body.token as string;
}
const as = (who: string) => ({ Authorization: `Bearer ${tokens[who]}` });

async function tableId(number: number) {
  return (await prisma.diningTable.findFirstOrThrow({ where: { outletId, tableNumber: number } })).id;
}

async function orderBody(extra: Record<string, unknown> = {}) {
  return {
    clientOrderId: randomUUID(),
    tableId: await tableId(7),
    items: [{ menuItemId: ids.PR108, quantity: 4 }],
    ...extra,
  };
}

beforeAll(async () => {
  const seeded = await seed(prisma, 4);
  outletId = seeded.outletId;
  for (const item of await prisma.menuItem.findMany({ where: { companyId: seeded.companyId } })) ids[item.code] = item.id;

  // A second restaurant company, to prove one company cannot see another's records.
  const other = await prisma.company.create({ data: { name: "Other Restaurants" } });
  const otherOutlet = await prisma.outlet.create({ data: { companyId: other.id, code: "OTH", name: "Other" } });
  otherOutletId = otherOutlet.id;
  await prisma.user.create({
    data: { companyId: other.id, outletId: otherOutlet.id, name: "Other captain", loginId: "othercaptain", credentialHash: bcrypt.hashSync("9999", 4), role: "CAPTAIN" },
  });
  await prisma.user.create({
    data: { companyId: other.id, name: "Other admin", loginId: "otheradmin", credentialHash: bcrypt.hashSync("other-admin-1", 4), role: "ADMIN" },
  });

  tokens.admin = await login(DEMO_LOGINS.admin);
  tokens.manager = await login(DEMO_LOGINS.manager);
  tokens.captain = await login(DEMO_LOGINS.captain);
  tokens.cashier = await login(DEMO_LOGINS.cashier);
  tokens.viewer = await login(DEMO_LOGINS.viewer);
  tokens.tandoor = await login(DEMO_LOGINS.tandoor);
  tokens.main = await login(DEMO_LOGINS.main);
  tokens.otherCaptain = await login({ loginId: "othercaptain", secret: "9999" });
  tokens.otherAdmin = await login({ loginId: "otheradmin", secret: "other-admin-1" });
});

afterEach(() => resetLoginFailures());

describe("health", () => {
  it("reports the database is up", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok", database: "up" });
    expect(res.body.version).toBeTruthy();
  });
});

describe("login", () => {
  it("returns a token and the person's scope", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ loginId: "sonu", pin: "1234" });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ role: "CAPTAIN", outletId });
    expect(res.body.user.companyId).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toContain("credentialHash");
  });
  it("refuses a wrong PIN, and gives the same answer for an unknown login", async () => {
    const wrong = await request(app).post("/api/v1/auth/login").send({ loginId: "sonu", pin: "0000" });
    const unknown = await request(app).post("/api/v1/auth/login").send({ loginId: "nobody", pin: "0000" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });
  it("locks a login after 5 wrong tries, even for the right PIN", async () => {
    for (let i = 0; i < 5; i++) await request(app).post("/api/v1/auth/login").send({ loginId: "main1", password: "bad" });
    const res = await request(app).post("/api/v1/auth/login").send({ loginId: "main1", password: DEMO_LOGINS.main.secret });
    expect(res.status).toBe(429);
  });
  it("stores no PIN or password in readable form", async () => {
    const users = await prisma.user.findMany();
    for (const u of users) expect(u.credentialHash).toMatch(/^\$2[aby]\$/);
  });
  it("needs a token everywhere else", async () => {
    expect((await request(app).get(`/api/v1/outlets/${outletId}/menu`)).status).toBe(401);
    expect((await request(app).post("/api/v1/orders").send({})).status).toBe(401);
  });
  it("stops working the moment the account is switched off", async () => {
    await prisma.user.update({ where: { loginId: "sonu" }, data: { active: false } });
    expect((await request(app).get(`/api/v1/outlets/${outletId}/menu`).set(as("captain"))).status).toBe(401);
    await prisma.user.update({ where: { loginId: "sonu" }, data: { active: true } });
    expect((await request(app).get(`/api/v1/outlets/${outletId}/menu`).set(as("captain"))).status).toBe(200);
  });
});

describe("menu and tables", () => {
  it("returns the menu with rates in paise, and keeps missing names empty", async () => {
    const res = await request(app).get(`/api/v1/outlets/${outletId}/menu`).set(as("captain"));
    expect(res.status).toBe(200);
    expect(res.body.ratesIncludeGst).toBe(true);
    const items = res.body.categories.flatMap((c: { items: unknown[] }) => c.items) as {
      code: string; nameEn: string | null; nameHi: string | null; portions: { name: string; ratesPaise: Record<string, number> }[];
    }[];
    const aloo = items.find((i) => i.code === "PR101")!;
    expect(aloo.nameEn).toBe("ALOO PARATHA");
    expect(aloo.nameHi).toBeNull(); // DL-06: never filled in by guessing
    expect(aloo.portions[0]!.ratesPaise).toEqual({ OPEN: 7000, AC: 9000 });
    const pbm = items.find((i) => i.code === "PR116")!;
    expect(pbm.nameHi).toBe("पनीर बटर मसाला");
    expect(pbm.portions[0]!.name).toBe("HALF");
  });
  it("lists the 40 open-area tables only", async () => {
    const res = await request(app).get(`/api/v1/outlets/${outletId}/tables`).set(as("captain"));
    expect(res.body.tables).toHaveLength(40);
    expect(new Set(res.body.tables.map((t: { area: string }) => t.area))).toEqual(new Set(["OPEN"]));
  });
});

describe("placing an order", () => {
  it("prices on the server, ignores prices from the tablet, and makes one ticket per station item", async () => {
    const res = await request(app)
      .post("/api/v1/orders")
      .set(as("captain"))
      .send(
        await orderBody({
          items: [
            { menuItemId: ids.PR108, quantity: 4, ratePaise: 1, totalPaise: 1 }, // roti 4 x 20
            { menuItemId: ids.PR101, quantity: 2, note: "makhan" }, // paratha 2 x 70
            { menuItemId: ids.PR111, quantity: 1 }, // dal makhani 220
            { menuItemId: ids.PR133, quantity: 1 }, // pakora 140
            { menuItemId: ids.PR139, quantity: 2 }, // chai 2 x 40
            { menuItemId: ids.PR136, quantity: 1 }, // salted lassi 70, counter item
          ],
          totalPaise: 1,
        }),
      );
    expect(res.status).toBe(201);
    expect(res.body.orderNumber).toMatch(/^MUR-\d{8}-\d{4}$/);
    expect(res.body.totalPaise).toBe((80 + 140 + 220 + 140 + 80 + 70) * 100);
    expect(res.body.tableNumber).toBe(7);
    const withTicket = res.body.items.filter((i: { ticket: unknown }) => i.ticket);
    expect(withTicket).toHaveLength(5); // the counter item has no ticket
    const stations = withTicket.map((i: { ticket: { station: string } }) => i.ticket.station).sort();
    expect(stations).toEqual(["CHAI", "HALWAI", "MAIN", "TANDOOR", "TANDOOR"]);
    const roti = res.body.items.find((i: { menuItemId: string }) => i.menuItemId === ids.PR108);
    expect(roti.ratePaise).toBe(2000);
  });

  it("returns the order with its tickets", async () => {
    const created = await request(app).post("/api/v1/orders").set(as("captain")).send(await orderBody());
    const res = await request(app).get(`/api/v1/orders/${created.body.id}`).set(as("captain"));
    expect(res.status).toBe(200);
    expect(res.body.items[0].ticket.station).toBe("TANDOOR");
  });

  it("accepts a repeat of the same order ID once: the first order comes back and nothing new is made", async () => {
    const body = await orderBody({ items: [{ menuItemId: ids.PR101, quantity: 1 }, { menuItemId: ids.PR111, quantity: 1 }] });
    const first = await request(app).post("/api/v1/orders").set(as("captain")).send(body);
    const second = await request(app).post("/api/v1/orders").set(as("captain")).send(body);
    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.headers["idempotent-replay"]).toBe("true");
    expect(second.body.id).toBe(first.body.id);
    expect(second.body.orderNumber).toBe(first.body.orderNumber);
    expect(await prisma.order.count({ where: { clientOrderId: body.clientOrderId } })).toBe(1);
    expect(await prisma.kitchenTicket.count({ where: { orderId: first.body.id } })).toBe(2);
  });

  it("makes exactly one order when the same order arrives 10 times at once", async () => {
    const body = await orderBody({ items: [{ menuItemId: ids.PR108, quantity: 2 }, { menuItemId: ids.PR111, quantity: 1 }] });
    const results = await Promise.all(
      Array.from({ length: 10 }, () => request(app).post("/api/v1/orders").set(as("captain")).send(body)),
    );
    expect(results.every((r) => r.status === 200 || r.status === 201)).toBe(true);
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(new Set(results.map((r) => r.body.id)).size).toBe(1);
    expect(await prisma.order.count({ where: { clientOrderId: body.clientOrderId } })).toBe(1);
    expect(await prisma.kitchenTicket.count({ where: { orderId: results[0]!.body.id } })).toBe(2);
  });

  it("gives every order its own number and every ticket its own place in line, even when 15 arrive together", async () => {
    const bodies = await Promise.all(
      Array.from({ length: 15 }, async (_, i) =>
        orderBody({
          // Items in different station orders, to prove two orders cannot deadlock.
          items:
            i % 2 === 0
              ? [{ menuItemId: ids.PR108, quantity: 1 }, { menuItemId: ids.PR111, quantity: 1 }, { menuItemId: ids.PR133, quantity: 1 }]
              : [{ menuItemId: ids.PR133, quantity: 1 }, { menuItemId: ids.PR111, quantity: 1 }, { menuItemId: ids.PR108, quantity: 1 }],
        }),
      ),
    );
    const results = await Promise.all(bodies.map((b) => request(app).post("/api/v1/orders").set(as("captain")).send(b)));
    expect(results.every((r) => r.status === 201)).toBe(true);
    expect(new Set(results.map((r) => r.body.orderNumber)).size).toBe(15);
    const tickets = results.flatMap((r) => r.body.items.map((i: { ticket: { station: string; sequenceNo: number } }) => i.ticket));
    for (const station of ["TANDOOR", "MAIN", "HALWAI"]) {
      const seqs = tickets.filter((t) => t.station === station).map((t) => t.sequenceNo);
      expect(new Set(seqs).size).toBe(seqs.length);
    }
  });

  it("refuses bad orders", async () => {
    const post = async (body: object) => request(app).post("/api/v1/orders").set(as("captain")).send(body);
    expect((await post(await orderBody({ items: [{ menuItemId: ids.PR108, quantity: 0 }] }))).status).toBe(400);
    expect((await post(await orderBody({ items: [] }))).status).toBe(400);
    const unknown = await post(await orderBody({ items: [{ menuItemId: randomUUID(), quantity: 1 }] }));
    expect(unknown.status).toBe(422);
    expect(unknown.body.error.code).toBe("ITEM_NOT_FOUND");
    const acTable = await post(await orderBody({ tableId: await tableId(45) }));
    expect(acTable.status).toBe(422);
    expect(acTable.body.error.code).toBe("TABLE_NOT_IN_USE");
    const qr = await post(await orderBody({ channel: "TABLE_QR" }));
    expect(qr.status).toBe(422);
    expect((await post(await orderBody({ tableId: randomUUID() }))).status).toBe(404);
  });

  it("does not let kitchen screens or viewers place orders", async () => {
    const res = await request(app).post("/api/v1/orders").set(as("tandoor")).send(await orderBody());
    expect(res.status).toBe(403);
  });
});

describe("the four order sources", () => {
  afterEach(() => {
    delete process.env.ENABLE_QR_ORDERS;
  });
  const qr = async (number: number) => ({ "X-Table-Token": tableToken(await tableId(number)) });

  it("saves counter, captain, table QR and order desk orders, each with its source name", async () => {
    process.env.ENABLE_QR_ORDERS = "true";
    const sends = [
      ["COUNTER", as("cashier")],
      ["CAPTAIN", as("captain")],
      ["TABLE_QR", await qr(7)],
      ["ORDER_DESK", as("manager")],
    ] as const;
    for (const [channel, headers] of sends) {
      const res = await request(app).post("/api/v1/orders").set(headers).send(await orderBody({ channel }));
      expect(res.status).toBe(201);
      expect((await prisma.order.findUniqueOrThrow({ where: { id: res.body.id } })).channel).toBe(channel);
    }
  });

  it("keeps table QR off unless it is switched on", async () => {
    const res = await request(app).post("/api/v1/orders").set(await qr(7)).send(await orderBody());
    expect(res.status).toBe(422);
  });

  it("takes the table from the QR code, and refuses a forged code or a borrowed order ID", async () => {
    process.env.ENABLE_QR_ORDERS = "true";
    const body = await orderBody({ tableId: await tableId(9) });
    const res = await request(app).post("/api/v1/orders").set(await qr(7)).send(body);
    expect(res.body.tableNumber).toBe(7);
    const forged = `${await tableId(8)}.${tableToken(await tableId(7)).split(".")[1]}`;
    expect((await request(app).post("/api/v1/orders").set({ "X-Table-Token": forged }).send(body)).status).toBe(401);
    expect((await request(app).post("/api/v1/orders").set(await qr(8)).send(body)).status).toBe(409);
  });

  it("does not let a captain label an order as counter or order desk", async () => {
    for (const channel of ["COUNTER", "ORDER_DESK"]) {
      const res = await request(app).post("/api/v1/orders").set(as("captain")).send(await orderBody({ channel }));
      expect(res.status).toBe(403);
    }
  });
});

describe("order status", () => {
  const create = async () =>
    (await request(app).post("/api/v1/orders").set(as("captain")).send(await orderBody())).body;
  const move = (id: string, who: string, status: string, reason?: string) =>
    request(app).post(`/api/v1/orders/${id}/status`).set(as(who)).send({ status, reason });
  const stored = async (id: string) => (await prisma.order.findUniqueOrThrow({ where: { id } })).status;

  it("refuses illegal moves and leaves the status unchanged", async () => {
    const order = await create();
    expect((await move(order.id, "captain", "SERVED")).status).toBe(409);
    expect((await move(order.id, "manager", "READY")).status).toBe(409);
    expect((await move(order.id, "manager", "DONE")).status).toBe(400);
    expect((await move(order.id, "viewer", "PREPARING")).status).toBe(403);
    expect((await move(order.id, "otherAdmin", "PREPARING")).status).toBe(404);
    expect(await stored(order.id)).toBe("PLACED");
  });

  it("moves in order, and SERVED is final", async () => {
    const order = await create();
    for (const status of ["PREPARING", "READY", "SERVED"]) {
      expect((await move(order.id, "manager", status)).status).toBe(200);
    }
    expect((await move(order.id, "manager", "CANCELLED", "delay")).status).toBe(409);
    expect(await stored(order.id)).toBe("SERVED");
  });

  it("needs a reason to cancel, and a manager once preparing has started", async () => {
    const order = await create();
    expect((await move(order.id, "captain", "CANCELLED")).status).toBe(400);
    await move(order.id, "manager", "PREPARING");
    expect((await move(order.id, "captain", "CANCELLED", "wrong entry")).status).toBe(403);
    expect((await move(order.id, "manager", "CANCELLED", "wrong entry")).status).toBe(200);
    expect(await prisma.kitchenTicket.count({ where: { orderId: order.id, status: "CANCELLED" } })).toBe(1);
  });

  it("becomes READY when the kitchen marks its ticket ready", async () => {
    const order = await create();
    await request(app).post(`/api/v1/kitchen/tickets/${order.items[0].ticket.id}/ready`).set(as("tandoor"));
    expect(await stored(order.id)).toBe("READY");
  });
});

describe("kitchen screens", () => {
  it("shows a station its own open tickets, oldest first, with the table and bilingual names", async () => {
    const res = await request(app).get("/api/v1/kitchen/tickets?station=TANDOOR").set(as("tandoor"));
    expect(res.status).toBe(200);
    expect(res.body.tickets.length).toBeGreaterThan(0);
    const seqs = res.body.tickets.map((t: { sequenceNo: number }) => t.sequenceNo);
    expect(seqs).toEqual([...seqs].sort((a: number, b: number) => a - b));
    expect(res.body.tickets.every((t: { station: string }) => t.station === "TANDOOR")).toBe(true);
    expect(res.body.tickets[0]).toMatchObject({ tableNumber: 7 });
    expect(res.body.tickets[0].item).toHaveProperty("nameHi");
    expect(res.body.tickets[0].item).toHaveProperty("nameEn");
  });
  it("keeps a screen to its own station, but lets a manager see any", async () => {
    expect((await request(app).get("/api/v1/kitchen/tickets?station=MAIN").set(as("tandoor"))).status).toBe(403);
    expect((await request(app).get("/api/v1/kitchen/tickets?station=MAIN").set(as("manager"))).status).toBe(200);
    expect((await request(app).get("/api/v1/kitchen/tickets?station=MAIN").set(as("captain"))).status).toBe(403);
    expect((await request(app).get("/api/v1/kitchen/tickets").set(as("tandoor"))).status).toBe(422);
  });
  it("marks a ticket ready once, and it leaves the open list", async () => {
    const list = await request(app).get("/api/v1/kitchen/tickets?station=TANDOOR").set(as("tandoor"));
    const target = list.body.tickets[0];
    const done = await request(app).post(`/api/v1/kitchen/tickets/${target.id}/ready`).set(as("tandoor"));
    expect(done.status).toBe(200);
    expect(done.body.status).toBe("READY");
    const again = await request(app).post(`/api/v1/kitchen/tickets/${target.id}/ready`).set(as("tandoor"));
    expect(again.status).toBe(200);
    expect(again.body.readyAt).toBe(done.body.readyAt);
    const after = await request(app).get("/api/v1/kitchen/tickets?station=TANDOOR").set(as("tandoor"));
    expect(after.body.tickets.map((t: { id: string }) => t.id)).not.toContain(target.id);
  });
  it("will not let one station mark another station's ticket ready", async () => {
    const list = await request(app).get("/api/v1/kitchen/tickets?station=MAIN").set(as("main"));
    const res = await request(app).post(`/api/v1/kitchen/tickets/${list.body.tickets[0].id}/ready`).set(as("tandoor"));
    expect(res.status).toBe(403);
  });
});

describe("one company cannot see another's records (BRD acceptance 1)", () => {
  it("answers 'not found', never the record", async () => {
    const order = await request(app).post("/api/v1/orders").set(as("captain")).send(await orderBody());
    const ticketId = order.body.items[0].ticket.id;

    expect((await request(app).get(`/api/v1/orders/${order.body.id}`).set(as("otherCaptain"))).status).toBe(404);
    expect((await request(app).get(`/api/v1/orders/${order.body.id}`).set(as("otherAdmin"))).status).toBe(404);
    expect((await request(app).get(`/api/v1/outlets/${outletId}/menu`).set(as("otherAdmin"))).status).toBe(404);
    expect((await request(app).get(`/api/v1/outlets/${outletId}/tables`).set(as("otherCaptain"))).status).toBe(404);
    expect((await request(app).post(`/api/v1/kitchen/tickets/${ticketId}/ready`).set(as("otherAdmin"))).status).toBe(404);
    expect(
      (await request(app).post("/api/v1/orders").set(as("otherAdmin")).send(await orderBody({ outletId }))).status,
    ).toBe(404);
    expect((await request(app).get(`/api/v1/kitchen/tickets?station=MAIN&outletId=${outletId}`).set(as("otherAdmin"))).status).toBe(404);
  });
  it("keeps a dhaba's own staff to their own dhaba", async () => {
    expect((await request(app).get(`/api/v1/outlets/${otherOutletId}/menu`).set(as("captain"))).status).toBe(404);
  });
});

describe("addresses that come after the first slice", () => {
  it("answers 501, and still needs a sign-in", async () => {
    expect((await request(app).post("/api/v1/imports/menu").set(as("admin"))).status).toBe(501);
    expect((await request(app).get("/api/v1/reports/day?outletId=x&date=2026-12-22").set(as("admin"))).status).toBe(501);
    expect((await request(app).post("/api/v1/imports/menu")).status).toBe(401);
  });
});

describe("each role can do only its allowed actions", () => {
  const ROLES = ["admin", "manager", "cashier", "captain", "tandoor", "viewer"] as const;
  type Who = (typeof ROLES)[number];

  // The permission table for the first slice. A change to it must be a decision.
  const canPlaceOrder: Record<Who, boolean> = { admin: true, manager: true, cashier: true, captain: true, tandoor: false, viewer: false };
  const canUseKitchen: Record<Who, boolean> = { admin: true, manager: true, cashier: false, captain: false, tandoor: true, viewer: false };

  // An administrator and a viewer belong to the whole company, so they name the dhaba.
  const withOutlet = (who: Who, extra: Record<string, unknown> = {}) =>
    who === "admin" ? { outletId, ...extra } : extra;

  it.each(ROLES)("%s: placing an order", async (who) => {
    const body = await orderBody(withOutlet(who));
    const res = await request(app).post("/api/v1/orders").set(as(who)).send(body);
    expect(res.status).toBe(canPlaceOrder[who] ? 201 : 403);
    // A refused role leaves no order behind.
    expect(await prisma.order.count({ where: { clientOrderId: body.clientOrderId } })).toBe(canPlaceOrder[who] ? 1 : 0);
  });

  it.each(ROLES)("%s: seeing the TANDOOR screen", async (who) => {
    const query = who === "admin" ? `&outletId=${outletId}` : "";
    const res = await request(app).get(`/api/v1/kitchen/tickets?station=TANDOOR${query}`).set(as(who));
    expect(res.status).toBe(canUseKitchen[who] ? 200 : 403);
  });

  it.each(ROLES)("%s: marking a ticket ready", async (who) => {
    const order = await request(app).post("/api/v1/orders").set(as("captain")).send(await orderBody());
    const ticket = order.body.items[0].ticket;
    const res = await request(app).post(`/api/v1/kitchen/tickets/${ticket.id}/ready`).set(as(who));
    expect(res.status).toBe(canUseKitchen[who] ? 200 : 403);
    const stored = await prisma.kitchenTicket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(stored.status).toBe(canUseKitchen[who] ? "READY" : "WAITING");
  });

  it("a kitchen screen is limited to its own station, a manager and an administrator are not", async () => {
    for (const station of ["TANDOOR", "MAIN", "HALWAI", "CHAI"]) {
      const own = await request(app).get(`/api/v1/kitchen/tickets?station=${station}`).set(as("tandoor"));
      expect(own.status).toBe(station === "TANDOOR" ? 200 : 403);
      expect((await request(app).get(`/api/v1/kitchen/tickets?station=${station}`).set(as("manager"))).status).toBe(200);
      expect((await request(app).get(`/api/v1/kitchen/tickets?station=${station}&outletId=${outletId}`).set(as("admin"))).status).toBe(200);
    }
  });

  it.each(ROLES)("%s: reading the menu, the tables and an order", async (who) => {
    // Every signed-in role of the company may look. Only some may change things.
    const order = await request(app).post("/api/v1/orders").set(as("captain")).send(await orderBody());
    expect((await request(app).get(`/api/v1/outlets/${outletId}/menu`).set(as(who))).status).toBe(200);
    expect((await request(app).get(`/api/v1/outlets/${outletId}/tables`).set(as(who))).status).toBe(200);
    expect((await request(app).get(`/api/v1/orders/${order.body.id}`).set(as(who))).status).toBe(200);
  });

  it("nobody without a sign-in can do any of it", async () => {
    const order = await request(app).post("/api/v1/orders").set(as("captain")).send(await orderBody());
    const ticketId = order.body.items[0].ticket.id;
    for (const res of [
      await request(app).get("/api/v1/kitchen/tickets?station=TANDOOR"),
      await request(app).post(`/api/v1/kitchen/tickets/${ticketId}/ready`),
      await request(app).get(`/api/v1/orders/${order.body.id}`),
      await request(app).get(`/api/v1/outlets/${outletId}/tables`),
    ]) {
      expect(res.status).toBe(401);
    }
  });

  it("only the roles in the table are the ones the seed creates", async () => {
    const roles = (await prisma.user.findMany({ select: { role: true }, distinct: ["role"] })).map((u) => u.role).sort();
    expect(roles).toEqual(["ADMIN", "CAPTAIN", "CASHIER", "KITCHEN_STATION", "MANAGER", "VIEWER"]);
  });
});


describe("the sold-out switch (decision DL-16: a switch only, no daily limits)", () => {
  const setSwitch = (who: string, itemCode: string, soldOut: boolean, forOutlet = outletId) =>
    request(app).put(`/api/v1/outlets/${forOutlet}/menu/${ids[itemCode]}/availability`).set(as(who)).send({ soldOut });
  const menu = async (who = "captain", forOutlet = outletId) =>
    (await request(app).get(`/api/v1/outlets/${forOutlet}/menu`).set(as(who))).body;
  const codesOnSale = (m: { categories: { items: { code: string }[] }[] }) =>
    m.categories.flatMap((c) => c.items.map((i) => i.code));
  const orderDal = async (who = "captain") =>
    request(app).post("/api/v1/orders").set(as(who)).send(await orderBody({ items: [{ menuItemId: ids.PR111, quantity: 1 }] }));
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  it("takes the item off the menu on every screen and lists it as sold out", async () => {
    expect((await setSwitch("manager", "PR111", true)).status).toBe(200);
    for (const who of ["captain", "cashier", "tandoor", "manager", "viewer"]) {
      const m = await menu(who);
      expect(codesOnSale(m)).not.toContain("PR111"); // the menu shows only what is on sale (Annexure A.3)
      expect(m.soldOut.map((i: { code: string }) => i.code)).toEqual(["PR111"]);
    }
    await setSwitch("manager", "PR111", false);
    expect(codesOnSale(await menu())).toContain("PR111");
    expect((await menu()).soldOut).toEqual([]);
  });

  it("refuses an order for a sold-out item, saves nothing of it, and takes orders again once switched back on", async () => {
    await setSwitch("manager", "PR111", true);
    const body = await orderBody({ items: [{ menuItemId: ids.PR108, quantity: 2 }, { menuItemId: ids.PR111, quantity: 1 }] });
    const refused = await request(app).post("/api/v1/orders").set(as("captain")).send(body);
    expect(refused.status).toBe(422);
    expect(refused.body.error.code).toBe("ITEM_SOLD_OUT");
    expect(refused.body.error.message).toContain("DAL MAKHANI");
    expect(await prisma.order.count({ where: { clientOrderId: body.clientOrderId } })).toBe(0); // the roti was not saved either
    await setSwitch("manager", "PR111", false);
    expect((await orderDal()).status).toBe(201);
  });

  it("is set per dhaba: another dhaba of the same company still sells the item", async () => {
    const second = await prisma.outlet.create({ data: { companyId: (await prisma.outlet.findUniqueOrThrow({ where: { id: outletId } })).companyId, code: "PAN", name: "Panipat" } });
    await setSwitch("manager", "PR111", true);
    expect(codesOnSale(await menu("admin", second.id))).toContain("PR111");
    expect(codesOnSale(await menu("admin", outletId))).not.toContain("PR111");
    await setSwitch("manager", "PR111", false);
  });

  it("is for shift managers and administrators only", async () => {
    for (const who of ["captain", "cashier", "tandoor", "viewer"]) {
      expect((await setSwitch(who, "PR111", true)).status).toBe(403);
    }
    expect(codesOnSale(await menu())).toContain("PR111");
    expect((await setSwitch("admin", "PR111", true)).status).toBe(200);
    await setSwitch("admin", "PR111", false);
    expect((await setSwitch("otherAdmin", "PR111", true)).status).toBe(404); // another company
    expect((await request(app).put(`/api/v1/outlets/${outletId}/menu/${ids.PR111}/availability`).send({ soldOut: true })).status).toBe(401);
    expect((await request(app).put(`/api/v1/outlets/${outletId}/menu/${ids.PR111}/availability`).set(as("manager")).send({ soldOut: "yes" })).status).toBe(400);
    expect((await request(app).put(`/api/v1/outlets/${outletId}/menu/${randomUUID()}/availability`).set(as("manager")).send({ soldOut: true })).status).toBe(404);
  });

  it("refuses all 20 orders that arrive together once the item is sold out", async () => {
    await setSwitch("manager", "PR111", true);
    const results = await Promise.all(Array.from({ length: 20 }, () => orderDal()));
    expect(results.every((r) => r.status === 422 && r.body.error.code === "ITEM_SOLD_OUT")).toBe(true);
    await setSwitch("manager", "PR111", false);
    const again = await Promise.all(Array.from({ length: 20 }, () => orderDal()));
    expect(again.every((r) => r.status === 201)).toBe(true);
  });

  it("makes no mistake when the switch is flipped in the middle of a rush", async () => {
    const [toggle, ...orders] = await Promise.all([setSwitch("manager", "PR111", true), ...Array.from({ length: 20 }, () => orderDal())]);
    expect(toggle.status).toBe(200);
    expect(orders.every((r) => r.status === 201 || (r.status === 422 && r.body.error.code === "ITEM_SOLD_OUT"))).toBe(true);
    // Once the switch has been saved, no later order gets through.
    const after = await Promise.all(Array.from({ length: 10 }, () => orderDal()));
    expect(after.every((r) => r.status === 422)).toBe(true);
    await setSwitch("manager", "PR111", false);
  });

  it("saving the switch waits for the orders already in progress", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let held!: () => void;
    const holding = new Promise<void>((r) => (held = r));
    // This stands in for an order that is in the middle of being saved.
    const inProgress = prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(hashtext(${availabilityLockKey(outletId)}))`;
        held();
        await gate;
      },
      { timeout: 15000 },
    );
    await holding;
    let finished = false;
    const toggle = setSwitch("manager", "PR111", true).then((r) => {
      finished = true;
      return r;
    });
    await sleep(600);
    expect(finished).toBe(false); // still waiting for the order in progress
    release();
    await inProgress;
    expect((await toggle).status).toBe(200);
    await setSwitch("manager", "PR111", false);
  });
});

