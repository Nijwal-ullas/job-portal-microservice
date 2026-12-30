import { Router } from 'express';
import type { RequestHandler } from 'express';

import type { InternalApplicationController } from '../controllers/InternalApplicationController.js';

export const createInternalApplicationRoutes = (
  controller: InternalApplicationController,
  authenticateInternalService: RequestHandler
): Router => {
  const router = Router();

  router.post(
    '/applications/:applicationId/interview-access',
    authenticateInternalService,
    controller.verifyInterviewAccess
  );

  router.post(
    '/applications/:applicationId/ats-access',
    authenticateInternalService,
    controller.verifyAtsAccess
  );

  router.get(
    '/recruiters/:recruiterId/workers/:workerId/access',
    authenticateInternalService,
    controller.verifyRecruiterWorkerAccess
  );

  router.post(
    '/applications/:applicationId/message-access',
    authenticateInternalService,
    controller.verifyMessageAccess
  );

  return router;
};
