import stripe from "../../config/stripe.js";

import { createOrders } from "../orders/order.service.js";

import { getOrderCollection } from "../orders/order.model.js";
import { getProductCollection } from "../products/product.model.js";

export async function createStripeCheckoutSession(
  customerId,
  items,
  deliveryAddress,
  phone,
) {
  // Create orders and reserve product stock.
  const orders = await createOrders(
    customerId,
    items,
    deliveryAddress,
    phone,
    "stripe",
  );

  try {
    const lineItems = [];

    // Build Stripe line items from the saved order data.
    for (const order of orders) {
      for (const item of order.items) {
        lineItems.push({
          price_data: {
            currency: "bdt",
            product_data: {
              name: item.name,
            },
            unit_amount: Math.round(item.price * 100),
          },
          quantity: item.quantity,
        });
      }

      // The delivery fee is charged only once.
      if (order.deliveryFee > 0) {
        lineItems.push({
          price_data: {
            currency: "bdt",
            product_data: {
              name: "Delivery Fee",
            },
            unit_amount: Math.round(order.deliveryFee * 100),
          },
          quantity: 1,
        });
      }
    }

    const orderIds = orders.map((order) => order._id.toString());

    const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      expires_at: Math.floor(Date.now() / 1000) + 1800,
      line_items: lineItems,

      metadata: {
        customerId,
        orderIds: orderIds.join(","),
      },

      payment_intent_data: {
        metadata: {
          customerId,
          orderIds: orderIds.join(","),
        },
      },

      success_url: `${clientUrl}/dashboard/customer/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/dashboard/customer/checkout`,
    });

    // Associate the Stripe session with all created orders.
    await getOrderCollection().updateMany(
      {
        _id: { $in: orders.map((order) => order._id) },
      },
      {
        $set: {
          stripeSessionId: session.id,
          updatedAt: new Date(),
        },
      },
    );

    return {
      sessionId: session.id,
      checkoutUrl: session.url,
    };
  } catch (error) {
    // Cancel Stripe orders and restore stock if session creation fails.
    for (const order of orders) {
      const result = await getOrderCollection().updateOne(
        {
          _id: order._id,
          customerId,
          paymentMethod: "stripe",
          paymentStatus: "pending",
          orderStatus: "pending",
        },
        {
          $set: {
            paymentStatus: "failed",
            orderStatus: "cancelled",
            updatedAt: new Date(),
          },
        },
      );

      // Restore stock only when the order was successfully cancelled.
      if (result.modifiedCount === 1) {
        for (const item of order.items) {
          await getProductCollection().updateOne(
            { _id: item.productId },
            {
              $inc: { stock: item.quantity },
              $set: { updatedAt: new Date() },
            },
          );
        }
      }
    }

    throw error;
  }
}

export async function handleStripeWebhookEvent(event) {
  const orders = getOrderCollection();
  const products = getProductCollection();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;

    const transactionId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id;

    if (session.payment_status !== "paid") {
      return;
    }

    await orders.updateMany(
      {
        stripeSessionId: session.id,
        paymentStatus: "pending",
      },
      {
        $set: {
          paymentStatus: "paid",
          transactionId,
          updatedAt: new Date(),
        },
      },
    );

    return;
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object;

    const pendingOrders = await orders
      .find({
        stripeSessionId: session.id,
        paymentStatus: "pending",
        orderStatus: "pending",
      })
      .toArray();

    for (const order of pendingOrders) {
      const result = await orders.updateOne(
        {
          _id: order._id,
          paymentStatus: "pending",
          orderStatus: "pending",
        },
        {
          $set: {
            paymentStatus: "failed",
            orderStatus: "cancelled",
            updatedAt: new Date(),
          },
        },
      );

      if (result.modifiedCount === 1) {
        for (const item of order.items) {
          await products.updateOne(
            { _id: item.productId },
            {
              $inc: { stock: item.quantity },
              $set: { updatedAt: new Date() },
            },
          );
        }
      }
    }
  }
}

// Verify a Stripe Checkout Session and update the customer's orders.
export async function verifyStripeCheckoutSession(sessionId, customerId) {
  // Retrieve the session directly from Stripe.
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const transactionId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;

  // Ensure the session belongs to the authenticated customer.
  if (session.metadata?.customerId !== customerId) {
    const error = new Error("You are not authorized to access this payment.");
    error.statusCode = 403;
    throw error;
  }

  const orders = getOrderCollection();

  // Find the orders associated with this Stripe session.
  const customerOrders = await orders
    .find({
      stripeSessionId: session.id,
      customerId,
    })
    .toArray();

  if (customerOrders.length === 0) {
    const error = new Error("No orders were found for this payment.");
    error.statusCode = 404;
    throw error;
  }

  // Do not confirm orders unless Stripe reports a successful payment.
  if (session.payment_status !== "paid") {
    return {
      paid: false,
      orders: customerOrders,
    };
  }

  // Mark pending orders as paid.
  await orders.updateMany(
    {
      stripeSessionId: session.id,
      customerId,
      paymentStatus: "pending",
      orderStatus: "pending",
    },
    {
      $set: {
        paymentStatus: "paid",
        transactionId,
        updatedAt: new Date(),
      },
    },
  );

  // Retrieve the updated orders.
  const updatedOrders = await orders
    .find({
      stripeSessionId: session.id,
      customerId,
    })
    .toArray();

  return {
    paid: updatedOrders.every((order) => order.paymentStatus === "paid"),
    orders: updatedOrders,
  };
}
