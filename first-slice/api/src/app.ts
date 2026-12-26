import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { ZodError } from "zod";
import { authenticate } from "./auth.js";
import { config } from "./config.js";
import { HttpError } from "./errors.js";
import { authRouter } from "./routes/auth.js";
import { healthRouter } from "./routes/health.js";
import { kitchenRouter } from "./routes/kitchen.js";
import { menuRouter } from "./routes/menu.js";
import { notInSliceRouter } from "./routes/notInSlice.js";
import { ordersRouter } from "./routes/orders.js";
import { qrRouter } from "./routes/qr.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: "100kb" }));

  const api = express.Router();
  api.use(healthRouter);
  api.use("/auth", authRouter);
  api.use(notInSliceRouter);
  api.use(qrRouter);
  api.use(authenticate, menuRouter, ordersRouter, kitchenRouter);
  app.use("/api/v1", api);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "No such address." } });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
      return;
    }
    if (err instanceof ZodError) {
      res.status(400).json({
        error: {
          code: "BAD_REQUEST",
          message: "The request is not valid.",
          details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
        },
      });
      return;
    }
    if (err && typeof err === "object" && "type" in err && err.type === "entity.parse.failed") {
      res.status(400).json({ error: { code: "BAD_REQUEST", message: "The request body is not valid JSON." } });
      return;
    }
    console.error(err);
    res.status(500).json({ error: { code: "INTERNAL", message: "Something went wrong on the server." } });
  };
  app.use(onError);

  return app;
}
