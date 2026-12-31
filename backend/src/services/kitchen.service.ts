
import prisma from "../config/prisma";
import { getIO } from "../socket";

interface KitchenTicketEvent {
  id: string;
  outletId: string;
  stationId: string;
  orderId: string;
  status: string;
  createdAt: Date;
}

export function publishKitchenTicket(
  ticket: KitchenTicketEvent
) {
  const room =
    `kitchen:${ticket.outletId}:${ticket.stationId}`;

  getIO().to(room).emit("ticket:new", {
    ...ticket,
    createdAt: ticket.createdAt.toISOString(),
  });
}

export async function recoverKitchenTickets(
  outletId: string,
  stationId: string,
  since?: Date
) {
  const tickets = await prisma.kitchenTicket.findMany({
    where: {
      outletId,
      stationId,

      ...(since
        ? { updatedAt: { gt: since } }
        : {
            status: {
              in: ["WAITING", "PREPARING"],
            },
          }),
    },
    include: {
      order: true,
      orderItem: {
        include: {
          menuItem: true,
          portion: true,
        },
      },
      station: true,
    },
    orderBy: [
      { updatedAt: "asc" },
      { id: "asc" },
    ],
  });

  return tickets;
}
