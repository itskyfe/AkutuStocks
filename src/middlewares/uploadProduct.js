const multer = require('multer');

const uploadProduct = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error('Format foto harus JPG, PNG, atau WebP');
      error.statusCode = 400;
      return cb(error);
    }

    cb(null, true);
  },
});

module.exports = uploadProduct;
