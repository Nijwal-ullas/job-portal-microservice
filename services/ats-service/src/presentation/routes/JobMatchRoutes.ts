import { Router } from 'express';
import type { JobMatchController } from '../controllers/JobMatchController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorizeWorker } from '../middlewares/authorizeWorker.js';

export const createJobMatchRoutes = (controller: JobMatchController): Router => {
  const router = Router();

  router.use(authenticate, authorizeWorker);

  router.get('/saved', controller.getSaved);

  router.get('/:jobId', controller.calculate);

  return router;
};
