import { Router } from "express";

import { generateAIResponseController } from "./ai.controller.js";

const router = Router();

router.post("/chat", generateAIResponseController);

export default router;
