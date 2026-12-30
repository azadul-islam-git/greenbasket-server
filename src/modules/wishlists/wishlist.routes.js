import express from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";

import {
  addToWishlistController,
  getWishlistController,
  removeFromWishlistController,
} from "./wishlist.controller.js";

const router = express.Router();

router.use(authenticate, authorizeRoles("normal_user"));

router.get("/", getWishlistController);
router.post("/:productId", addToWishlistController);
router.delete("/:productId", removeFromWishlistController);

export default router;
