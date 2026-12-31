import { Server } from "socket.io";
import type { Server as HttpServer } from "node:http";

let io: Server | null = null;

export function initializeSocket(server: HttpServer) {
  io = new Server(server, {
    cors: {
      origin: (
        process.env.CORS_ORIGIN ||
        process.env.FRONTEND_URL ||
        "http://localhost:5173"
      ).split(",").map((origin) => origin.trim()),
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join-kitchen", (data: {
      outletId: string;
      stationId: string;
    }) => {
      // TODO: Validate user authorization before
      // allowing access to an outlet/station room.
      if (!data?.outletId || !data?.stationId) {
        return;
      }

      socket.join(
        `kitchen:${data.outletId}:${data.stationId}`
      );

      console.log("Kitchen screen joined:", socket.id);
    });

    socket.on("disconnect", (reason) => {
      console.log("Client disconnected:", reason);
    });
  });

  return io;
}

export function getIO() {
  if (!io) {
    throw new Error("Socket.IO server is not initialized");
  }

  return io;
}
