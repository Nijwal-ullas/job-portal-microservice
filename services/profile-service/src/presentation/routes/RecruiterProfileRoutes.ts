import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { RecruiterProfileController } from '../controllers/RecruiterProfileController.js';
import { authorizeRole } from '../middlewares/authorizeRole.js';
import { uploadRecruiterDocument } from '../middlewares/uploadRecruiterDocuments.js';

export const createRecruiterProfileRoutes = (
  controller: RecruiterProfileController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  router.post('/', authenticate, authorizeRole('RECRUITER'), controller.create);
  router.get('/me', authenticate, authorizeRole('RECRUITER'), controller.get);
  router.patch('/me', authenticate, authorizeRole('RECRUITER'), controller.update);
  router.get('/public/:userId', authenticate, controller.getPublicProfile);
  router.post(
    '/verification-documents',
    authenticate,
    authorizeRole('RECRUITER'),
    uploadRecruiterDocument.single('document'),
    controller.uploadVerificationDocument
  );

  return router;
};
