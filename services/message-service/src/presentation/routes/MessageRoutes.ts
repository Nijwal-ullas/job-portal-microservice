import { Router } from 'express';

import type { MessageController } from '../controllers/MessageController.js';

import { authorizeRole } from '../middlewares/authorizeRole.js';

export const createMessageRoutes = (
  controller: MessageController,
  authenticate: import('express').RequestHandler
): Router => {
  const router = Router();

  router.post(
    '/conversations/application/:applicationId',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER'),
    controller.getOrCreateConversation
  );

  router.get(
    '/conversations',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER'),
    controller.getUserConversations
  );

  router.post(
    '/conversations/:conversationId/messages',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER'),
    controller.sendMessage
  );

  router.get(
    '/conversations/:conversationId/messages',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER'),
    controller.getMessageHistory
  );

  router.patch(
    '/conversations/:conversationId/read',
    authenticate,
    authorizeRole('WORKER', 'RECRUITER'),
    controller.markMessagesAsRead
  );

  return router;
};
