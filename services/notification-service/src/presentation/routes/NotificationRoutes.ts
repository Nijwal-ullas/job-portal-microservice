import { Router } from 'express';

import type { NotificationController } from '../controllers/NotificationController.js';
import { authorizeRole } from '../middlewares/authorizeRole.js';

export const createNotificationRoutes = (
  controller: NotificationController,
  authenticate: import('express').RequestHandler
): Router => {
  const router = Router();

  router.get(
    '/',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER', 'ADMIN'),
    controller.getNotifications
  );

  router.get(
    '/unread-count',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER', 'ADMIN'),
    controller.getUnreadCount
  );

  router.patch(
    '/read-all',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER', 'ADMIN'),
    controller.markAllNotificationsAsRead
  );

  router.patch(
    '/:notificationId/read',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER', 'ADMIN'),
    controller.markNotificationAsRead
  );

  router.delete(
    '/:notificationId',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER', 'ADMIN'),
    controller.deleteNotification
  );

  router.patch(
    '/conversations/:conversationId/read',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER', 'ADMIN'),
    controller.markConversationMessagesAsRead
  );

  return router;
};
