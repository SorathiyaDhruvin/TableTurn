import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import menuRoutes from "./routes/menu.routes";
import prisma from "./config/prisma";

dotenv.config();

const app = express();

app.use(cors({
  origin: "http://localhost:5173"
}));


app.use(express.json());



app.get("/api/result", (_req, res) => {
  res.json({
    success: true,
    message: "TableTurn Menu API running"
  });
});



app.get("/api/outlets", async (_req, res) => {
  try {
    const outlets = await prisma.outlet.findMany({
      orderBy: { name: "asc" }
    });

    res.json({
      success: true,
      data: outlets
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Unable to load outlets"
    });
  }
});

app.use("/api", menuRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
