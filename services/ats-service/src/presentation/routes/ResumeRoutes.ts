import { Router } from 'express';
import type { RequestHandler } from 'express';
import multer from 'multer';
import type { ResumeController } from '../controllers/ResumeController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorizeWorker } from '../middlewares/authorizeWorker.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      callback(new Error('Only PDF and DOCX files are allowed'));
      return;
    }

    callback(null, true);
  },
});

const authorizeRecruiter: RequestHandler = (_req, res, next) => {
  const user = res.locals.user as { userId: string; role: string } | undefined;

  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
    return;
  }

  if (user.role !== 'RECRUITER') {
    res.status(403).json({
      success: false,
      message: 'Only recruiters can access applicant ATS details',
    });
    return;
  }

  next();
};

export const createResumeRoutes = (controller: ResumeController): Router => {
  const router = Router();

  router.get(
    '/recruiter/:applicationId/:resumeId',
    authenticate,
    authorizeRecruiter,
    controller.getResumeForRecruiter
  );

  router.post('/upload', authenticate, authorizeWorker, upload.single('resume'), controller.upload);

  router.get('/history', authenticate, authorizeWorker, controller.getMyResumes);

  router.get('/:id', authenticate, authorizeWorker, controller.getResumeById);

  return router;
};
