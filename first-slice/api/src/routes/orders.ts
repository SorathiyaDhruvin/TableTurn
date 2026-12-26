import { Router } from "express";
import { requireRole } from "../auth.js";
import { prisma } from "../db.js";
import { notFound } from "../errors.js";
import { changeStatus, statusSchema } from "../services/orderStatus.js";
import { orderInclude, placeOrder, placeOrderSchema, serializeOrder } from "../services/placeOrder.js";

export const ordersRouter = Router();

// Kitchen screens and report viewers never place orders.
const canOrder = requireRole("CAPTAIN", "CASHIER", "MANAGER", "ADMIN");

ordersRouter.post("/orders", canOrder, async (req, res) => {
  const input = placeOrderSchema.parse(req.body);
  const { order, replay } = await placeOrder(req.user!, input);
  // 201 for a new order. 200 for a repeat of one already saved, with the first order returned.
  res.status(replay ? 200 : 201).set("Idempotent-Replay", String(replay)).json(serializeOrder(order));
});

ordersRouter.post("/orders/:id/status", async (req, res) => {
  const order = await changeStatus(req.user!, String(req.params.id), statusSchema.parse(req.body));
  res.json(serializeOrder(order));
});

ordersRouter.get("/orders/:id", async (req, res) => {
  const user = req.user!;
  const order = await prisma.order.findFirst({
    where: {
      id: String(req.params.id),
      companyId: user.companyId,
      ...(user.outletId ? { outletId: user.outletId } : {}),
    },
    include: orderInclude,
  });
  if (!order) throw notFound("Order");
  res.json(serializeOrder(order));
});
