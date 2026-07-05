import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import authRoutes from "./modules/auth/authRoutes";
import transferRoutes from "./modules/transfers/transferRoutes";
import paymentRoutes from "./modules/payments/paymentRoutes";
import agentRoutes from "./modules/agents/agentRoutes";
import adminRoutes from "./modules/admin/adminRoutes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.frontendBaseUrl, credentials: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  if (env.nodeEnv !== "test") {
    app.use(morgan("dev"));
  }

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", environment: env.nodeEnv, time: new Date().toISOString() });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/transfers", transferRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/agents", agentRoutes);
  app.use("/api/admin", adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
