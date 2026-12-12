import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { ApplicationController } from '../controllers/ApplicationController.js';
import { authorizeRole } from '../middlewares/authorizeRole.js';

export const createApplicationRoutes = (
  controller: ApplicationController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  router.post('/', authenticate, authorizeRole('WORKER'), controller.apply);

  router.get(
    '/my-applications',
    authenticate,
    authorizeRole('WORKER'),
    controller.getMyApplications
  );

  router.patch('/:id/withdraw', authenticate, authorizeRole('WORKER'), controller.withdraw);

  router.get(
    '/recruiter',
    authenticate,
    authorizeRole('RECRUITER'),
    controller.getRecruiterApplications
  );

  router.get('/job/:id', authenticate, authorizeRole('RECRUITER'), controller.getJobApplications);

  router.patch('/:id/status', authenticate, authorizeRole('RECRUITER'), controller.changeStatus);

  router.get('/:id', authenticate, controller.getById);

  router.get(
    '/admin/workers/:workerId/applications',
    authenticate,
    authorizeRole('ADMIN'),
    controller.getWorkerApplicationsByAdmin
  );

  router.get(
    '/admin/all',
    authenticate,
    authorizeRole('ADMIN'),
    controller.getAllApplicationsByAdmin
  );

  return router;
};
