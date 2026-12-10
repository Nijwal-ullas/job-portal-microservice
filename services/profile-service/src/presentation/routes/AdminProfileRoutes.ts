import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AdminProfileController } from '../controllers/AdminProfileController.js';
import { authorizeRole } from '../middlewares/authorizeRole.js';

export const createAdminProfileRoutes = (
  controller: AdminProfileController,
  authenticate: RequestHandler
): Router => {
  const router = Router();

  router.get('/recruiters', authenticate, authorizeRole('ADMIN'), controller.getAllRecruiters);

  return router;
};
