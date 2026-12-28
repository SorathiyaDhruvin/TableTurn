"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const env_1 = require("./config/env");
const menu_routes_1 = __importDefault(require("./routes/menu.routes"));
const prisma_1 = __importDefault(require("./config/prisma"));
(0, env_1.loadEnv)();
const app = (0, express_1.default)();
const allowedOrigins = (process.env.CORS_ORIGIN ||
    process.env.FRONTEND_URL ||
    "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Allow non-browser requests (e.g. curl, health checks, server-to-server)
        if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
            callback(null, true);
            return;
        }
        callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
}));
app.use(express_1.default.json());
app.get("/health", (_req, res) => {
    res.status(200).json({
        status: "success",
        message: "TableTurn API is running",
    });
});
app.get("/api/health", async (_req, res) => {
    try {
        await prisma_1.default.$queryRaw `SELECT 1`;
        res.status(200).json({
            status: "success",
            database: "connected",
            message: "TableTurn API is healthy",
        });
    }
    catch (error) {
        console.error("Database health check failed:", error);
        res.status(503).json({
            status: "error",
            database: "disconnected",
            message: "Database connection failed",
        });
    }
});
app.get("/api/result", (_req, res) => {
    res.json({
        success: true,
        message: "TableTurn Menu API running",
    });
});
app.get("/api/outlets", async (_req, res) => {
    try {
        const outlets = await prisma_1.default.outlet.findMany({
            orderBy: { name: "asc" },
        });
        res.json({
            success: true,
            data: outlets,
        });
    }
    catch (error) {
        console.error("Unable to load outlets:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load outlets",
        });
    }
});
app.use("/api", menu_routes_1.default);
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
});
app.use((err, _req, res, _next) => {
    console.error("Unhandled error:", err);
    res.status(500).json({
        success: false,
        message: err.message || "Internal server error",
    });
});
const PORT = Number(process.env.PORT) || 5000;
const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Backend running on port ${PORT}`);
});
async function shutdown(signal) {
    console.log(`${signal} received, shutting down gracefully...`);
    server.close(async () => {
        await prisma_1.default.$disconnect();
        process.exit(0);
    });
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
//# sourceMappingURL=index.js.map