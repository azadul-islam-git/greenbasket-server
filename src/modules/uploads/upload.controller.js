import { uploadImageToImgBB } from "./upload.service.js";

export async function uploadImageController(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
    }

    const imageUrl = await uploadImageToImgBB(req.file);

    return res.status(200).json({
      success: true,
      message: "Image uploaded successfully.",
      imageUrl,
    });
  } catch (error) {
    next(error);
  }
}
