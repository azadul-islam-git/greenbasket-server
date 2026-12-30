import express from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

import {
  createStripeCheckoutSessionController,
  verifyStripeCheckoutSessionController,
} from "./payment.controller.js";

const router = express.Router();

// Create Stripe Checkout Session.
router.post(
  "/stripe/checkout-session",
  authenticate,
  authorizeRoles("normal_user"),
  createStripeCheckoutSessionController,
);

// Verify Stripe payment.
router.get(
  "/stripe/verify-session/:sessionId",
  authenticate,
  authorizeRoles("normal_user"),
  verifyStripeCheckoutSessionController,
);

export default router;
