import { useEffect, useState } from "react";
import { socket } from "../services/socket";
import { recoverKitchenTickets } from "../services/kitchen.service";

interface KitchenTicket {
  id: string;
  orderId: string;
  outletId: string;
  stationId: string;
  status: string;
  createdAt: string;
}

export function useKitchenTickets(
  outletId: string,
  stationId: string
) {
  const [tickets, setTickets] = useState<KitchenTicket[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!outletId || !stationId) return;

    let active = true;

    // Avoid duplicate tickets when live and recovery events overlap.
    const addTickets = (incoming: KitchenTicket[]) => {
      if (!active) return;

      setTickets((previous) => {
        const ticketMap = new Map(
          previous.map((ticket) => [ticket.id, ticket])
        );

        incoming.forEach((ticket) => {
          ticketMap.set(ticket.id, ticket);
        });

        return Array.from(ticketMap.values());
      });
    };

    const recover = async () => {
      try {
        setError("");

        const result = await recoverKitchenTickets(
          outletId,
          stationId
        );

        // Adjust this according to your actual API response.
        const recovered = result.data ?? [];

        addTickets(recovered);
      } catch (err) {
        console.error("Ticket recovery failed:", err);
        if (active) setError("Unable to recover missed tickets");
      } finally {
        if (active) setLoading(false);
      }
    };

    const handleNewTicket = (ticket: KitchenTicket) => {
      addTickets([ticket]);
    };

    const handleConnect = () => {
      setConnected(true);

      // Join the kitchen room after connection.
      socket.emit("join-kitchen", { outletId, stationId });

      // Recover tickets after every connection/reconnection.
      void recover();
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    // Register listeners before connecting to avoid missing live events.
    socket.on("ticket:new", handleNewTicket);
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    socket.connect();

    return () => {
      active = false;
      socket.off("ticket:new", handleNewTicket);
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.disconnect();
    };
  }, [outletId, stationId]);

  return { tickets, connected, loading, error };
}