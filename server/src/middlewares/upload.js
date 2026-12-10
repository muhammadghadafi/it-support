const multer = require('multer');

const MAX_SIZE_MB = 2;

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(png|jpe?g|webp)$/.test(file.mimetype)) return cb(null, true);
    cb({ name: 'BadRequest', message: 'Attachment must be an image (png, jpg, webp)' });
  }
});

module.exports.MAX_SIZE_MB = MAX_SIZE_MB;
