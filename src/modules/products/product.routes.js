import express from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

import {
  createProductController,
  getMyProductsController,
  updateProductController,
  deleteProductController,
  getPublicProductsController,
  getProductFilterMetaController,
  getPublicProductByIdController,
} from "./product.controller.js";

const router = express.Router();

router.get("/", getPublicProductsController);

// Public: Get filter metadata (categories and price range).
router.get("/meta", getProductFilterMetaController);

// Store manager: Get products belonging to their assigned store.
router.get(
  "/my-products",
  authenticate,
  authorizeRoles("store_manager"),
  getMyProductsController,
);

// Public: Get a single product by ID.
router.get("/:id", getPublicProductByIdController);

// Store manager: Create a product for their assigned store.
router.post(
  "/",
  authenticate,
  authorizeRoles("store_manager"),
  createProductController,
);

router.put(
  "/:id",
  authenticate,
  authorizeRoles("store_manager"),
  updateProductController,
);

router.delete(
  "/:id",
  authenticate,
  authorizeRoles("store_manager"),
  deleteProductController,
);

export default router;
