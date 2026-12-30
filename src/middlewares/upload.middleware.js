import multer from "multer";

const storage = multer.memoryStorage();

function imageFileFilter(req, file, callback) {
  if (!file.mimetype.startsWith("image/")) {
    const error = new Error("Only image files are allowed.");
    error.statusCode = 400;
    return callback(error);
  }

  callback(null, true);
}

const upload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

export default upload;
