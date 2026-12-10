import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { WorkerProfileController } from '../controllers/WorkerProfileController.js';
import { authorizeRole } from '../middlewares/authorizeRole.js';
import { uploadResume } from '../middlewares/uploadResume.js';

export const createWorkerProfileRoutes = (
  controller: WorkerProfileController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  router.post('/', authenticate, authorizeRole('WORKER'), controller.create);

  router.get('/me', authenticate, authorizeRole('WORKER'), controller.get);

  router.patch('/me', authenticate, authorizeRole('WORKER'), controller.update);

  router.get('/:userId', authenticate, authorizeRole('RECRUITER'), controller.getByUserId);

  router.post(
    '/me/resume',
    (req, res, next) => {
      console.log('RESUME ROUTE HIT');
      next();
    },
    authenticate,
    authorizeRole('WORKER'),
    uploadResume.single('resume'),
    (req, res, next) => {
      console.log('MULTER COMPLETED:', {
        fileReceived: !!req.file,
        fileName: req.file?.originalname,
        fileSize: req.file?.size,
      });
      next();
    },
    controller.uploadResume
  );

  return router;
};
