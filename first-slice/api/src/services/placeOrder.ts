import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { AuthUser } from "../auth.js";
import { config } from "../config.js";
import { businessDateFor } from "../businessDate.js";
import { prisma } from "../db.js";
import { HttpError, forbidden, notFound, unprocessable } from "../errors.js";
import { Prisma } from "../generated/prisma/client.js";
import type { StationCode } from "../generated/prisma/enums.js";
import { requireOutlet } from "../access.js";
import { lockAvailabilityShared } from "./availability.js";
import { nextNumber } from "./counters.js";

export const placeOrderSchema = z.object({
  // Made on the tablet when Send is tapped. A repeat of the same ID returns the
  // first order and creates nothing. If a caller leaves it out, the server makes
  // one, and that order has no repeat protection.
  clientOrderId: z.string().trim().min(8).max(64).optional(),
  outletId: z.string().optional(),
  tableId: z.string().optional(),
  tableNumber: z.number().int().positive().optional(),
  channel: z.enum(["COUNTER", "CAPTAIN", "TABLE_QR", "ORDER_DESK"]).optional(),
  takenAt: z.string().datetime().optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        portionId: z.string().optional(),
        portion: z.enum(["HALF", "FULL", "STANDARD"]).optional(),
        quantity: z.number().int().min(1).max(99),
        note: z.string().trim().max(200).optional(),
      }),
    )
    .min(1)
    .max(60),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

export const orderInclude = {
  table: true,
  captain: { select: { id: true, name: true } },
  items: { include: { ticket: true }, orderBy: { id: "asc" } },
} satisfies Prisma.OrderInclude;

export type OrderWithDetail = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export function serializeOrder(o: OrderWithDetail) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    clientOrderId: o.clientOrderId,
    status: o.status,
    channel: o.channel,
    outletId: o.outletId,
    tableId: o.tableId,
    tableNumber: o.table.tableNumber,
    captain: o.captain,
    takenAt: o.takenAt,
    receivedAt: o.receivedAt,
    totalPaise: o.totalPaise,
    ratesIncludeGst: true,
    items: o.items.map((i) => ({
      id: i.id,
      menuItemId: i.menuItemId,
      nameEn: i.nameEnSnapshot,
      nameHi: i.nameHiSnapshot,
      portion: i.portionSnapshot,
      quantity: i.quantity,
      ratePaise: i.ratePaiseSnapshot,
      lineTotalPaise: i.lineTotalPaise,
      note: i.note,
      station: i.stationCode,
      ticket: i.ticket
        ? {
            id: i.ticket.id,
            station: i.ticket.stationCode,
            sequenceNo: i.ticket.sequenceNo,
            status: i.ticket.status,
          }
        : null,
    })),
  };
}

export async function findExisting(outletId: string, clientOrderId: string) {
  return prisma.order.findUnique({
    where: { outletId_clientOrderId: { outletId, clientOrderId } },
    include: orderInclude,
  });
}

// Who is ordering: a signed-in member of staff, or a guest who scanned a table's QR code.
export type Orderer =
  | AuthUser
  | { id: null; role: null; companyId: string; outletId: string; guestTableId: string };

export async function placeOrder(
  user: Orderer,
  input: PlaceOrderInput,
): Promise<{ order: OrderWithDetail; replay: boolean }> {
  const guest = user.role === null ? user : null;
  const channel = guest ? "TABLE_QR" : (input.channel ?? "CAPTAIN");
  if (channel === "TABLE_QR" && (!guest || !config.qrOrders)) {
    throw unprocessable("CHANNEL_NOT_AVAILABLE", "Guest table-QR ordering is not part of Release 1.0.");
  }

  if (user.role === "CAPTAIN" && (channel === "COUNTER" || channel === "ORDER_DESK")) {
    throw forbidden("A captain cannot place counter or order desk orders.");
  }

  const outletId = user.outletId ?? input.outletId;
  if (!outletId) throw unprocessable("OUTLET_REQUIRED", "Send outletId.");
  if (input.outletId && user.outletId && input.outletId !== user.outletId) throw notFound("Dhaba");
  const outlet = await requireOutlet(user, outletId);

  const clientOrderId = input.clientOrderId ?? randomUUID();

  // A repeat of an order already saved: return the first one, create nothing.
  const existing = await findExisting(outlet.id, clientOrderId);
  if (existing) {
    if (existing.companyId !== user.companyId) throw notFound("Order");
    // A guest is never shown someone else's order by reusing its ID.
    if (guest && (existing.channel !== "TABLE_QR" || existing.tableId !== guest.guestTableId)) {
      throw new HttpError(409, "ORDER_ID_USED", "This order ID is already used.");
    }
    return { order: existing, replay: true };
  }

  const table = await prisma.diningTable.findFirst({
    where: {
      outletId: outlet.id,
      ...(guest
        ? { id: guest.guestTableId } // the QR code decides the table, not the request
        : input.tableId
          ? { id: input.tableId }
          : { tableNumber: input.tableNumber ?? -1 }),
    },
    include: { area: true },
  });
  if (!table) throw notFound("Table");
  if (!table.active) throw unprocessable("TABLE_NOT_IN_USE", `Table ${table.tableNumber} is not open for ordering yet.`);

  // Prices come from the server's own menu. Anything a tablet sends about price is ignored.
  const menuItems = await prisma.menuItem.findMany({
    where: { companyId: user.companyId, id: { in: [...new Set(input.items.map((i) => i.menuItemId))] } },
    include: { portions: { include: { rates: true } } },
  });
  const byId = new Map(menuItems.map((m) => [m.id, m]));

  let total = 0;
  const lines = input.items.map((line) => {
    const item = byId.get(line.menuItemId);
    if (!item) throw unprocessable("ITEM_NOT_FOUND", "An item in the order is not on this menu.");
    if (!item.active) {
      throw unprocessable("ITEM_NOT_AVAILABLE", `${item.nameEn ?? item.nameHi ?? item.code} is not on sale.`);
    }

    const portion = line.portionId
      ? item.portions.find((p) => p.id === line.portionId)
      : line.portion
        ? item.portions.find((p) => p.portionName === line.portion)
        : item.portions.length === 1
          ? item.portions[0]
          : undefined;
    if (!portion) throw unprocessable("PORTION_REQUIRED", "Choose a valid portion for each item.");

    const rate = portion.rates.find((r) => r.areaType === table.area.type);
    if (!rate) throw unprocessable("NO_RATE", "This item has no rate for this seating area.");
    // Safety net for decision R6: nothing above MRP is ever charged.
    if (item.isMrp && item.mrpPaise !== null && rate.ratePaise > item.mrpPaise) {
      throw new HttpError(500, "MRP_VIOLATION", "Rate above MRP refused.");
    }

    const lineTotal = rate.ratePaise * line.quantity;
    total += lineTotal;
    return {
      item,
      portion,
      quantity: line.quantity,
      note: line.note || null,
      ratePaise: rate.ratePaise,
      lineTotal,
    };
  });

  const takenAt = input.takenAt ? new Date(input.takenAt) : new Date();
  const businessDate = businessDateFor(new Date());

  try {
    const created = await prisma.$transaction(async (tx) => {


      // Sold-out check, under the dhaba's shared lock: an order cannot slip in after the
      // switch has been saved. One sold-out item refuses the whole order, so nothing is half-saved.
      await lockAvailabilityShared(tx, outlet.id);
      const soldOut = await tx.outletAvailability.findMany({
        where: { outletId: outlet.id, isSoldOut: true, menuItemId: { in: lines.map((l) => l.item.id) } },
        include: { menuItem: true },
      });
      if (soldOut.length > 0) {
        const names = soldOut.map((s) => s.menuItem.nameEn ?? s.menuItem.nameHi ?? s.menuItem.code).join(", ");
        throw unprocessable("ITEM_SOLD_OUT", `${names} is sold out. Take it off the order and send again.`);
      }

      // Order first, then ticket counters in a fixed order, so two orders at once cannot deadlock.
      const orderSeq = await nextNumber(tx, outlet.id, businessDate, "ORDER");
      const orderNumber = `${outlet.code}-${businessDate.replaceAll("-", "")}-${String(orderSeq).padStart(4, "0")}`;

      const order = await tx.order.create({
        data: {
          companyId: user.companyId,
          outletId: outlet.id,
          tableId: table.id,
          captainId: user.id,
          orderNumber,
          channel,
          clientOrderId,
          businessDate,
          takenAt,
          totalPaise: total,
          items: {
            create: lines.map((l) => ({
              menuItemId: l.item.id,
              portionId: l.portion.id,
              nameEnSnapshot: l.item.nameEn,
              nameHiSnapshot: l.item.nameHi,
              portionSnapshot: l.portion.portionName,
              quantity: l.quantity,
              ratePaiseSnapshot: l.ratePaise,
              lineTotalPaise: l.lineTotal,
              note: l.note,
              stationCode: l.item.stationCode,
            })),
          },
        },
        include: { items: true },
      });

      // One ticket per item that is made at a station. Counter items get none.
      // Stations are visited in a fixed order so two orders at once cannot deadlock.
      const stations = [
        ...new Set(order.items.map((i) => i.stationCode).filter((s): s is StationCode => s !== null)),
      ].sort();
      for (const station of stations) {
        for (const item of order.items.filter((i) => i.stationCode === station)) {
          const seq = await nextNumber(tx, outlet.id, businessDate, `TICKET:${station}`);
          await tx.kitchenTicket.create({
            data: {
              orderId: order.id,
              orderItemId: item.id,
              outletId: outlet.id,
              stationCode: station,
              businessDate,
              sequenceNo: seq,
            },
          });
        }
      }

      return tx.order.findUniqueOrThrow({ where: { id: order.id }, include: orderInclude });
    });
    return { order: created, replay: false };
  } catch (err) {
    // Two copies of the same order arrived together. The database let one in.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const winner = await findExisting(outlet.id, clientOrderId);
      if (winner && guest && (winner.channel !== "TABLE_QR" || winner.tableId !== guest.guestTableId)) {
        throw new HttpError(409, "ORDER_ID_USED", "This order ID is already used.");
      }
      if (winner) return { order: winner, replay: true };
    }
    throw err;
  }
}
