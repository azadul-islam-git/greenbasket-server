import express from "express";
import { createProductController } from "./product.controller.js";

const router = express.Router();

router.post("/", createProductController);

export default router;
