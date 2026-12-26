import { Router } from "express";
import { z } from "zod";
import { requireOutlet } from "../access.js";
import { requireRole } from "../auth.js";
import { prisma } from "../db.js";
import { forbidden, notFound, unprocessable } from "../errors.js";
import type { KitchenTicket, OrderItem, Order, DiningTable } from "../generated/prisma/client.js";

export const kitchenRouter = Router();

const stationSchema = z.enum(["TANDOOR", "MAIN", "HALWAI", "CHAI"]);
const canSeeKitchen = requireRole("KITCHEN_STATION", "MANAGER", "ADMIN");

type TicketRow = KitchenTicket & { orderItem: OrderItem; order: Order & { table: DiningTable } };

function serializeTicket(t: TicketRow) {
  return {
    id: t.id,
    station: t.stationCode,
    sequenceNo: t.sequenceNo,
    status: t.status,
    orderId: t.orderId,
    orderNumber: t.order.orderNumber,
    tableNumber: t.order.table.tableNumber,
    takenAt: t.order.takenAt,
    createdAt: t.createdAt,
    readyAt: t.readyAt,
    item: {
      nameHi: t.orderItem.nameHiSnapshot,
      nameEn: t.orderItem.nameEnSnapshot,
      portion: t.orderItem.portionSnapshot,
      quantity: t.orderItem.quantity,
      note: t.orderItem.note,
    },
  };
}

const ticketInclude = { orderItem: true, order: { include: { table: true } } } as const;

// Open tickets for one station, oldest first. (Bus tickets first at the tandoor
// arrives with bus groups, decision DL-05.)
kitchenRouter.get("/kitchen/tickets", canSeeKitchen, async (req, res) => {
  const user = req.user!;
  const station = stationSchema.safeParse(req.query.station);
  if (!station.success) throw unprocessable("STATION_REQUIRED", "Send station=TANDOOR, MAIN, HALWAI or CHAI.");

  // A kitchen screen sees only its own station.
  if (user.role === "KITCHEN_STATION" && user.stationCode !== station.data) {
    throw forbidden("This screen belongs to another station.");
  }

  const outletId = user.outletId ?? (typeof req.query.outletId === "string" ? req.query.outletId : undefined);
  if (!outletId) throw unprocessable("OUTLET_REQUIRED", "Send outletId.");
  const outlet = await requireOutlet(user, outletId);

  const tickets = await prisma.kitchenTicket.findMany({
    where: { outletId: outlet.id, stationCode: station.data, status: "WAITING" },
    orderBy: [{ businessDate: "asc" }, { sequenceNo: "asc" }],
    include: ticketInclude,
  });
  res.json({ outletId: outlet.id, station: station.data, tickets: tickets.map(serializeTicket) });
});

kitchenRouter.post("/kitchen/tickets/:id/ready", canSeeKitchen, async (req, res) => {
  const user = req.user!;
  const ticket = await prisma.kitchenTicket.findFirst({
    where: {
      id: String(req.params.id),
      outlet: { companyId: user.companyId },
      ...(user.outletId ? { outletId: user.outletId } : {}),
    },
    include: ticketInclude,
  });
  if (!ticket) throw notFound("Ticket");
  if (user.role === "KITCHEN_STATION" && user.stationCode !== ticket.stationCode) {
    throw forbidden("This ticket belongs to another station.");
  }

  if (ticket.status === "READY") {
    res.json(serializeTicket(ticket)); // already ready: same answer, nothing changes
    return;
  }
  if (ticket.status !== "WAITING") throw unprocessable("ILLEGAL_STATUS", "This ticket cannot be marked ready.");

  // The order follows its tickets: PREPARING after the first is ready, READY after the last.
  const updated = await prisma.$transaction(async (tx) => {
    // Lock the order, so two stations finishing together cannot both miss the last ticket.
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${ticket.orderId} FOR UPDATE`;
    await tx.kitchenTicket.updateMany({
      where: { id: ticket.id, status: "WAITING" },
      data: { status: "READY", readyAt: new Date() },
    });
    const waiting = await tx.kitchenTicket.count({ where: { orderId: ticket.orderId, status: "WAITING" } });
    await tx.order.updateMany({
      where: { id: ticket.orderId, status: { in: ["PLACED", "PREPARING"] } },
      data: { status: waiting === 0 ? "READY" : "PREPARING" },
    });
    return tx.kitchenTicket.findUniqueOrThrow({ where: { id: ticket.id }, include: ticketInclude });
  });
  res.json(serializeTicket(updated));
});
