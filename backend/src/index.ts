import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "node:http";
import menuRoutes from "./routes/menu.routes";
import prisma from "./config/prisma";
import { initializeSocket } from "./socket";
import orderRoutes from "./routes/order.routes";
import kitchenRoutes from "./routes/kitchen.routes";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

// Create one HTTP server for Express and Socket.IO.
const server = createServer(app);

// Initialize Socket.IO.
initializeSocket(server);

app.get("/api/result", (_req, res) => {
  res.json({
    success: true,
    message: "TableTurn Menu API running",
  });
});

app.get("/api/outlets", async (_req, res) => {
  try {
    const outlets = await prisma.outlet.findMany({
      orderBy: { name: "asc" },
    });

    res.json({
      success: true,
      data: outlets,
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Unable to load outlets",
    });
  }
});

app.use("/api", menuRoutes);
app.use("/api/kitchen", kitchenRoutes);
app.use("/api", orderRoutes);


const PORT = Number(process.env.PORT) || 5000;

// IMPORTANT: Start the HTTP server, not app.listen().
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend running on port ${PORT}`);
  console.log("Socket.IO server initialized");
});
