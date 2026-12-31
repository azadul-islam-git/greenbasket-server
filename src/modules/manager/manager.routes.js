import express from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

import { getManagerDashboardStatsController } from "./manager.controller.js";

const router = express.Router();

router.get(
  "/dashboard-stats",
  authenticate,
  authorizeRoles("store_manager"),
  getManagerDashboardStatsController,
);

export default router;
