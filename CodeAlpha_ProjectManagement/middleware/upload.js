// middleware/upload.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { nanoid } = require('nanoid');

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const makeStorage = (destDir) => {
  ensureDir(destDir);
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, destDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${nanoid(12)}${ext}`);
    },
  });
};

const imageFileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  const isValid = allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype);
  if (isValid) return cb(null, true);
  cb(new Error('Only image files (jpg, jpeg, png, gif, webp) are allowed'));
};

const maxSizeBytes = (parseInt(process.env.MAX_FILE_UPLOAD_MB, 10) || 10) * 1024 * 1024;

exports.uploadAvatar = multer({
  storage: makeStorage(process.env.UPLOAD_AVATAR_DIR || 'uploads/avatars'),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: imageFileFilter,
});

exports.uploadAttachment = multer({
  storage: makeStorage(process.env.UPLOAD_ATTACHMENT_DIR || 'uploads/attachments'),
  limits: { fileSize: maxSizeBytes },
});
