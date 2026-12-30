function createUploadError(message, statusCode = 502) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export async function uploadImageToImgBB(file) {
  const apiKey = process.env.IMGBB_API_KEY;

  if (!apiKey) {
    throw createUploadError("ImgBB API key is not configured.", 500);
  }

  const formData = new URLSearchParams();

  formData.append("image", file.buffer.toString("base64"));

  let response;

  try {
    response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw createUploadError(
      "Unable to reach the image hosting service. Please try again.",
      502,
    );
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.success || !result.data?.url) {
    throw createUploadError(
      result.error?.message || "Image upload failed.",
      502,
    );
  }

  return result.data.url;
}
