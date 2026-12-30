import { Router } from 'express';
import type { RequestHandler } from 'express';

import type { InternalJobController } from '../controllers/InternalJobController.js';

export const createInternalJobRoutes = (
  controller: InternalJobController,
  authenticateInternalService: RequestHandler
): Router => {
  const router = Router();

  router.get('/:jobId/details', authenticateInternalService, controller.getDetails);

  return router;
};
