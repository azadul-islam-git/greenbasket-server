import express from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

import {
  getAdminDashboardStatsController,
  getAllStoreManagersController,
  updateStoreManagerStatusController,
  getAllTransactionsController,
} from "./admin.controller.js";

const router = express.Router();

router.get(
  "/dashboard-stats",
  authenticate,
  authorizeRoles("admin"),
  getAdminDashboardStatsController,
);

router.get(
  "/store-managers",
  authenticate,
  authorizeRoles("admin"),
  getAllStoreManagersController,
);

router.patch(
  "/store-managers/:id/status",
  authenticate,
  authorizeRoles("admin"),
  updateStoreManagerStatusController,
);

router.get(
  "/transactions",
  authenticate,
  authorizeRoles("admin"),
  getAllTransactionsController,
);

export default router;
