import { Router } from "express";
import { tableIdFromToken } from "../auth.js";
import { config } from "../config.js";
import { prisma } from "../db.js";
import { HttpError, notFound } from "../errors.js";
import { placeOrder, placeOrderSchema, serializeOrder } from "../services/placeOrder.js";

export const qrRouter = Router();

// Same address as staff orders. Requests without a table QR token go on to the signed-in routes.
qrRouter.post("/orders", async (req, res, next) => {
  const token = req.header("x-table-token");
  if (!token) return next();
  if (!config.qrOrders) {
    throw new HttpError(422, "CHANNEL_NOT_AVAILABLE", "Guest table-QR ordering is not part of Release 1.0.");
  }

  const table = await prisma.diningTable.findUnique({
    where: { id: tableIdFromToken(token) },
    include: { outlet: true },
  });
  if (!table) throw notFound("Table");

  const { order, replay } = await placeOrder(
    { id: null, role: null, companyId: table.outlet.companyId, outletId: table.outletId, guestTableId: table.id },
    placeOrderSchema.parse(req.body),
  );
  res.status(replay ? 200 : 201).set("Idempotent-Replay", String(replay)).json(serializeOrder(order));
});
