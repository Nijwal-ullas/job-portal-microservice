import multer from 'multer';

const storage = multer.memoryStorage();

const fileFilter: multer.Options['fileFilter'] = (_req, file, callback) => {
  const isPdf =
    file.mimetype === 'application/pdf' && file.originalname.toLowerCase().endsWith('.pdf');

  if (!isPdf) {
    callback(new Error('Only PDF documents are allowed'));
    return;
  }

  callback(null, true);
};

export const uploadRecruiterDocument = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});
