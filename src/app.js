import express from "express";
import cors from "cors";

import apiRoutes from "./routes/index.js";
import { initializeDatabase } from "./config/initialize-database.js";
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

// Initialize MongoDB and indexes before handling API requests.
// This also works when Vercel uses this file as its Express entrypoint.
app.use(async (req, res, next) => {
  try {
    await initializeDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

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
