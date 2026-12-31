import express from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

import {
  createStoreController,
  getAvailableStoreManagersController,
  getPublicStoresController,
} from "./store.controller.js";

const router = express.Router();

// Public: List active stores.
router.get("/", getPublicStoresController);

// Admin: Get store managers who don't have an assigned store.
router.get(
  "/available-managers",
  authenticate,
  authorizeRoles("admin"),
  getAvailableStoreManagersController,
);

// Admin: Create a store and assign it to a manager.
router.post("/", authenticate, authorizeRoles("admin"), createStoreController);

export default router;
