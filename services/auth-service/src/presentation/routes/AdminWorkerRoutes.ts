import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AdminWorkerController } from '../controllers/AdminWorkerController.js';

export const createAdminWorkerRoutes = (
  controller: AdminWorkerController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  const authorizeAdmin: RequestHandler = (_req, res, next) => {
    if (res.locals.user?.role !== 'ADMIN') {
      res.status(403).json({
        success: false,
        message: 'Admin access required',
      });
      return;
    }

    next();
  };

  router.use(authenticate, authorizeAdmin);

  router.get('/workers', controller.getAll);

  router.patch('/workers/:id/status', controller.updateStatus);

  return router;
};
