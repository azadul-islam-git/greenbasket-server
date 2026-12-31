import express from "express";

import healthRoutes from "./health.routes.js";
import productRoutes from "../modules/products/product.routes.js";
import storeRoutes from "../modules/stores/store.routes.js";
import orderRoutes from "../modules/orders/order.routes.js";
import authRoutes from "./auth.routes.js";
import uploadRoutes from "../modules/uploads/upload.routes.js";
import adminRoutes from "../modules/admin/admin.routes.js";
import managerRoutes from "../modules/manager/manager.routes.js";
import paymentRoutes from "../modules/payments/payment.routes.js";
import aiRoutes from "../modules/ai/ai.routes.js";
import wishlistRoutes from "../modules/wishlists/wishlist.routes.js";
import reviewRoutes, {
  productReviewRoutes,
} from "../modules/reviews/review.routes.js";

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/products", productReviewRoutes);
router.use("/products", productRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/stores", storeRoutes);
router.use("/uploads", uploadRoutes);
router.use("/admin", adminRoutes);
router.use("/manager", managerRoutes);
router.use("/ai", aiRoutes);
router.use("/wishlists", wishlistRoutes);
router.use("/reviews", reviewRoutes);

export default router;
