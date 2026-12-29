import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { InternalUserController } from '../controllers/InternalUserController.js';

export const createInternalUserRoutes = (
  controller: InternalUserController,
  authenticateInternalService: RequestHandler
): Router => {
  const router = Router();

  router.use(authenticateInternalService);

  router.get('/:userId/status', controller.getUserStatus);
  router.get('/admins', controller.getActiveAdmins);

  return router;
};
