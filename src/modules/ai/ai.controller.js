import { generateAIResponse } from "./ai.service.js";

export async function generateAIResponseController(req, res, next) {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid message.",
      });
    }

    if (message.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 1000 characters.",
      });
    }

    const response = await generateAIResponse(message.trim());

    return res.status(200).json({
      success: true,
      message: "AI response generated successfully.",
      data: {
        response,
      },
    });
  } catch (error) {
    next(error);
  }
}
