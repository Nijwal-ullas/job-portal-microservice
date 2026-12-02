import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { WorkerProfileController } from '../controllers/WorkerProfileController.js';
import { authorizeRole } from '../middlewares/authorizeRole.js';

export const createWorkerProfileRoutes = (
  controller: WorkerProfileController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  router.post('/', authenticate, authorizeRole('WORKER'), controller.create);

  router.get('/me', authenticate, authorizeRole('WORKER'), controller.get);

  router.patch('/me', authenticate, authorizeRole('WORKER'), controller.update);

  return router;
};
