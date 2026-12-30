import {
  cancelStripeCheckoutSession,
  createStripeCheckoutSession,
  verifyStripeCheckoutSession,
} from "./payment.service.js";

export async function createStripeCheckoutSessionController(req, res, next) {
  try {
    const { items, deliveryAddress, phone } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    if (typeof deliveryAddress !== "string" || !deliveryAddress.trim()) {
      return res.status(400).json({
        success: false,
        message: "Delivery address is required.",
      });
    }

    if (typeof phone !== "string" || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required.",
      });
    }

    const session = await createStripeCheckoutSession(
      req.user.id,
      items,
      deliveryAddress.trim(),
      phone.trim(),
    );

    return res.status(201).json({
      success: true,
      message: "Stripe Checkout Session created successfully.",
      data: session,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
}

// Cancel an open Stripe Checkout Session.
export async function cancelStripeCheckoutSessionController(req, res, next) {
  try {
    const { sessionId } = req.params;

    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({
        success: false,
        message: "A valid Stripe session ID is required.",
      });
    }

    const result = await cancelStripeCheckoutSession(sessionId, req.user.id);

    return res.status(200).json({
      success: true,
      message: "Payment cancelled successfully.",
      data: result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
}

// Verify a Stripe Checkout Session.
export async function verifyStripeCheckoutSessionController(req, res, next) {
  try {
    const { sessionId } = req.params;

    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({
        success: false,
        message: "A valid Stripe session ID is required.",
      });
    }

    const result = await verifyStripeCheckoutSession(sessionId, req.user.id);

    return res.status(200).json({
      success: true,
      message: result.paid
        ? "Payment verified successfully."
        : "Payment has not been completed.",
      data: result,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
}
