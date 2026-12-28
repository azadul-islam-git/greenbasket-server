import multer from "multer";

const storage = multer.memoryStorage();

function imageFileFilter(req, file, callback) {
  if (!file.mimetype.startsWith("image/")) {
    return callback(new Error("Only image files are allowed."));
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
