import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { JobController } from '../controllers/JobController.js';
import { authorizeRole } from '../middlewares/authorizeRole.js';

export const createJobRoutes = (
  controller: JobController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  router.post('/', authenticate, authorizeRole('RECRUITER'), controller.create);

  router.get('/my-jobs', authenticate, authorizeRole('RECRUITER'), controller.getMyJobs);

  router.put('/:id', authenticate, authorizeRole('RECRUITER'), controller.update);

  router.patch('/:id/status', authenticate, authorizeRole('RECRUITER'), controller.changeStatus);

  router.delete('/:id', authenticate, authorizeRole('RECRUITER'), controller.remove);

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);

  router.get('/admin/all', authenticate, authorizeRole('ADMIN'), controller.getAllForAdmin);

  router.patch(
    '/admin/:id/status',
    authenticate,
    authorizeRole('ADMIN'),
    controller.adminChangeStatus
  );

  router.delete('/admin/:id', authenticate, authorizeRole('ADMIN'), controller.adminRemove);

  router.patch('/admin/:id/restore', authenticate, authorizeRole('ADMIN'), controller.adminRestore);

  return router;
};
