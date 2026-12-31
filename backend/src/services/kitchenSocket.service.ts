import { getIO } from "../socket";

interface KitchenTicketEvent {
  id: string;
  outletId: string;
  stationId: string;
  orderId: string;
  status: string;
  createdAt: string;
}

export function publishKitchenTicket(
  ticket: KitchenTicketEvent
) {
  const room =
    `kitchen:${ticket.outletId}:${ticket.stationId}`;

  getIO().to(room).emit("ticket:new", ticket);
}