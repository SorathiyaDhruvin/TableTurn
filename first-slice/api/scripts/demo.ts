// Shows the three checks of the order task against a running API with the seed data.
import { randomUUID } from "node:crypto";
import { DEMO_LOGINS } from "../prisma/seed.js";
import { tableToken } from "../src/auth.js";
import { config } from "../src/config.js";
import { prisma } from "../src/db.js";

const BASE = `http://localhost:${config.port}/api/v1`;

async function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: (await res.json()) as any };
}

async function signIn(login: { loginId: string; secret: string }) {
  const res = await post("/auth/login", { loginId: login.loginId, password: login.secret });
  if (res.status !== 200) throw new Error(`Sign in failed for ${login.loginId}: ${res.body.error.message}`);
  return { authorization: `Bearer ${res.body.token}` };
}

try {
  const table = await prisma.diningTable.findFirstOrThrow({ where: { tableNumber: 7, outlet: { code: "MUR" } } });
  const item = async (code: string) => (await prisma.menuItem.findFirstOrThrow({ where: { code } })).id;
  const items = [
    { menuItemId: await item("PR111"), quantity: 1 }, // Dal Makhani
    { menuItemId: await item("PR108"), quantity: 4 }, // Tandoori Roti
  ];
  const captain = await signIn(DEMO_LOGINS.captain);
  const sources = [
    ["COUNTER", await signIn(DEMO_LOGINS.cashier)],
    ["CAPTAIN", captain],
    ["TABLE_QR", { "x-table-token": tableToken(table.id) }],
    ["ORDER_DESK", await signIn(DEMO_LOGINS.manager)],
  ] as const;

  console.log("1. A two-item order from each source");
  let captainOrder = "";
  for (const [channel, headers] of sources) {
    const res = await post("/orders", { channel, tableId: table.id, clientOrderId: randomUUID(), items }, headers);
    if (res.status !== 201) throw new Error(`${channel}: ${res.status} ${res.body.error.message}`);
    console.log(`   ${res.body.orderNumber}  source=${res.body.channel}  total=Rs ${res.body.totalPaise / 100}`);
    if (channel === "CAPTAIN") captainOrder = res.body.id;
  }

  console.log("2. Same items, sent with a fake price of Rs 1");
  const cheat = await post(
    "/orders",
    { tableId: table.id, clientOrderId: randomUUID(), totalPaise: 100, items: items.map((i) => ({ ...i, ratePaise: 100 })) },
    captain,
  );
  console.log(`   server total is still Rs ${cheat.body.totalPaise / 100}`);

  console.log("3. Illegal status change: PLACED to SERVED");
  const bad = await post(`/orders/${captainOrder}/status`, { status: "SERVED" }, captain);
  const after = await prisma.order.findUniqueOrThrow({ where: { id: captainOrder } });
  console.log(`   HTTP ${bad.status}: ${bad.body.error.message}`);
  console.log(`   status in the database is still ${after.status}`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
