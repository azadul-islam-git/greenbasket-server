import { ObjectId } from "mongodb";

import {
  createOrders,
  getOrdersByCustomerId,
  getCustomerOrderStats,
  getOrdersByStoreId,
  updateOrderStatus,
  cancelCustomerOrder,
} from "./order.service.js";

import { getStoreByManagerId } from "../stores/store.service.js";

const ALLOWED_ORDER_STATUSES = [
  "confirmed",
  "processing",
  "ready_for_delivery",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export async function createOrderController(req, res, next) {
  try {
    const { items, deliveryAddress, phone, paymentMethod } = req.body;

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

    if (!["cod"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method.",
      });
    }

    const result = await createOrders(
      req.user.id,
      items,
      deliveryAddress.trim(),
      phone.trim(),
      paymentMethod,
    );

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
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

export async function getMyOrdersController(req, res, next) {
  try {
    const orders = await getOrdersByCustomerId(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Your orders retrieved successfully.",
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyOrderStatsController(req, res, next) {
  try {
    const statistics = await getCustomerOrderStats(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Your order statistics retrieved successfully.",
      statistics,
    });
  } catch (error) {
    next(error);
  }
}

export async function getManagerOrdersController(req, res, next) {
  try {
    const store = await getStoreByManagerId(req.user.id);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "No store is assigned to this manager.",
      });
    }

    const orders = await getOrdersByStoreId(store._id);

    return res.status(200).json({
      success: true,
      message: "Store orders retrieved successfully.",
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatusController(req, res, next) {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    if (!ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    const store = await getStoreByManagerId(req.user.id);

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "No store is assigned to this manager.",
      });
    }

    const order = await updateOrderStatus(id, store._id, orderStatus);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found in your store.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully.",
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelMyOrderController(req, res, next) {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await cancelCustomerOrder(id, req.user.id);

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      data: order,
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
