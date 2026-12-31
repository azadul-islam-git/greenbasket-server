import express from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

import {
  createOrderController,
  getMyOrdersController,
  getMyOrderStatsController,
  getManagerOrdersController,
  updateOrderStatusController,
  cancelMyOrderController,
} from "./order.controller.js";

const router = express.Router();

// Customer: Place an order.
router.post(
  "/",
  authenticate,
  authorizeRoles("normal_user"),
  createOrderController,
);

// Customer: Get their own orders.
router.get(
  "/my-orders",
  authenticate,
  authorizeRoles("normal_user"),
  getMyOrdersController,
);

// Customer: Aggregated order statistics for the dashboard.
router.get(
  "/my-stats",
  authenticate,
  authorizeRoles("normal_user"),
  getMyOrderStatsController,
);

// Customer: Cancel their own pending order.
router.patch(
  "/:id/cancel",
  authenticate,
  authorizeRoles("normal_user"),
  cancelMyOrderController,
);

// Store manager: Get orders belonging to their assigned store.
router.get(
  "/manager-orders",
  authenticate,
  authorizeRoles("store_manager"),
  getManagerOrdersController,
);

// Store manager: Update an order's status.
router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("store_manager"),
  updateOrderStatusController,
);

export default router;
