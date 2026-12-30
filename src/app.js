import express from "express";
import cors from "cors";

import apiRoutes from "./routes/index.js";
import { stripeWebhookController } from "./modules/payments/payment.webhook.controller.js";

import {
  notFoundHandler,
  errorHandler,
} from "./middlewares/error.middleware.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
  }),
);

// Stripe webhook must receive the raw request body.
app.post(
  "/api/payments/stripe/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhookController,
);

app.use(express.json());

// API Routes
app.use("/api", apiRoutes);

// Handle unknown routes
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

export default app;
