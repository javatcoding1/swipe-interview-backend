const multer = require('multer');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, 'uploads'),
  filename: (_req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const fileFilter = (_req, file, cb) => {
  const ok = ['application/pdf',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
            .includes(file.mimetype);
  cb(ok ? null : new Error('Only PDF or DOCX allowed'), ok);
};

module.exports = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 }});
