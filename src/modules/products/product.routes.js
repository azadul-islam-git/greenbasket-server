import express from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";
import { createProductController } from "./product.controller.js";

const router = express.Router();

router.post(
  "/",
  authenticate,
  authorizeRoles("store_manager"),
  createProductController,
);

export default router;
