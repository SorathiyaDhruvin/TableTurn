import { z } from "zod";
import type { AuthUser } from "../auth.js";
import { prisma } from "../db.js";
import { HttpError, forbidden, notFound } from "../errors.js";
import type { Role } from "../generated/prisma/enums.js";
import { orderInclude } from "./placeOrder.js";

export const statusSchema = z.object({
  status: z.enum(["PREPARING", "READY", "SERVED", "CANCELLED"]),
  reason: z.string().trim().min(3).max(200).optional(),
});

// Which status may follow which. SERVED and CANCELLED are final.
const NEXT: Record<string, string[]> = {
  PLACED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["SERVED", "CANCELLED"],
  SERVED: [],
  CANCELLED: [],
};

function allowedRoles(from: string, to: string): Role[] {
  const managers: Role[] = ["MANAGER", "ADMIN"];
  if (to === "PREPARING") return [...managers, "KITCHEN_STATION"];
  if (to === "READY") return managers; // stations mark their own tickets ready instead
  if (to === "SERVED") return [...managers, "CAPTAIN", "CASHIER"];
  // Cancelling: once kitchen work has started, only a manager.
  return from === "PLACED" ? [...managers, "CAPTAIN", "CASHIER"] : managers;
}

export async function changeStatus(user: AuthUser, orderId: string, input: z.infer<typeof statusSchema>) {
  const scope = {
    id: orderId,
    companyId: user.companyId,
    ...(user.outletId ? { outletId: user.outletId } : {}),
  };
  const order = await prisma.order.findFirst({ where: scope, include: orderInclude });
  if (!order) throw notFound("Order");

  const from = order.status;
  const to = input.status;
  // Counter items have no kitchen step, so such an order can be handed over directly.
  const noKitchen = from === "PLACED" && to === "SERVED" && order.items.every((i) => !i.ticket);
  if (!NEXT[from]?.includes(to) && !noKitchen) {
    throw new HttpError(409, "ILLEGAL_STATUS", `An order cannot move from ${from} to ${to}.`);
  }
  if (!allowedRoles(from, to).includes(user.role)) throw forbidden();
  if (user.role === "KITCHEN_STATION" && !order.items.some((i) => i.ticket?.stationCode === user.stationCode)) {
    throw forbidden("This order has nothing for your station.");
  }
  if (to === "CANCELLED" && !input.reason) {
    throw new HttpError(400, "REASON_REQUIRED", "Give a reason to cancel.");
  }

  await prisma.$transaction(async (tx) => {
    // Matching on the old status stops two people changing the same order at once.
    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: from },
      data: {
        status: to,
        statusChangedById: user.id,
        statusChangedAt: new Date(),
        cancelReason: to === "CANCELLED" ? input.reason : undefined,
      },
    });
    if (count === 0) throw new HttpError(409, "ORDER_CHANGED", "The order was just changed. Reload and try again.");
    if (to === "READY") {
      await tx.kitchenTicket.updateMany({
        where: { orderId: order.id, status: "WAITING" },
        data: { status: "READY", readyAt: new Date() },
      });
    }
    if (to === "CANCELLED") {
      await tx.kitchenTicket.updateMany({ where: { orderId: order.id }, data: { status: "CANCELLED" } });
    }
  });
  return prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: orderInclude });
}
