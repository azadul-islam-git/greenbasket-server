import express from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

import {
  createReviewController,
  deleteReviewController,
  getAllReviewsController,
  getProductReviewsController,
  getReviewEligibilityController,
  updateReviewController,
} from "./review.controller.js";

export const productReviewRoutes = express.Router();

// Public: List reviews and rating summary for a product.
productReviewRoutes.get("/:id/reviews", getProductReviewsController);

// Customer: Check whether they can review a product.
productReviewRoutes.get(
  "/:id/reviews/eligibility",
  authenticate,
  authorizeRoles("normal_user"),
  getReviewEligibilityController,
);

// Customer: Create a review for a purchased product.
productReviewRoutes.post(
  "/:id/reviews",
  authenticate,
  authorizeRoles("normal_user"),
  createReviewController,
);

const router = express.Router();

// Public: List all product reviews.
router.get("/", getAllReviewsController);

// Customer: Update/delete their own review.
router.patch(
  "/:id",
  authenticate,
  authorizeRoles("normal_user"),
  updateReviewController,
);

router.delete(
  "/:id",
  authenticate,
  authorizeRoles("normal_user"),
  deleteReviewController,
);

export default router;
