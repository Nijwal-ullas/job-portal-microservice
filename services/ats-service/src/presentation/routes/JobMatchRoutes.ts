import { Router } from 'express';

import type { JobMatchController } from '../controllers/JobMatchController.js';

import { authenticate } from '../middlewares/authenticate.js';
import { authorizeWorker } from '../middlewares/authorizeWorker.js';
import { authorizeRecruiter } from '../middlewares/authorizeRecruiter.js';

export const createJobMatchRoutes = (controller: JobMatchController): Router => {
  const router = Router();

  router.get(
    '/recruiter/:applicationId',
    authenticate,
    authorizeRecruiter,
    controller.calculateForRecruiter
  );

  router.get('/saved', authenticate, authorizeWorker, controller.getSaved);

  router.get('/:jobId', authenticate, authorizeWorker, controller.calculate);

  return router;
};
