import express from "express";

import { createStoreController } from "./store.controller.js";

const router = express.Router();

router.post("/", createStoreController);

export default router;
