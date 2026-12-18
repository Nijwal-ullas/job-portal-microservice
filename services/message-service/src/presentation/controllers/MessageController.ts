import type { Request, Response, NextFunction } from 'express';

import type { GetOrCreateConversation } from '../../application/use-cases/GetOrCreateConversation.js';
import type { GetUserConversations } from '../../application/use-cases/GetUserConversations.js';
import type { SendMessage } from '../../application/use-cases/SendMessage.js';
import type { GetMessageHistory } from '../../application/use-cases/GetMessageHistory.js';
import type { MarkMessagesAsRead } from '../../application/use-cases/MarkMessagesAsRead.js';

export class MessageController {
  constructor(
    private readonly getOrCreateConversationUseCase: GetOrCreateConversation,
    private readonly getUserConversationsUseCase: GetUserConversations,
    private readonly sendMessageUseCase: SendMessage,
    private readonly getMessageHistoryUseCase: GetMessageHistory,
    private readonly markMessagesAsReadUseCase: MarkMessagesAsRead
  ) {}

  getOrCreateConversation = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      const conversation = await this.getOrCreateConversationUseCase.execute({
        applicationId: req.params.applicationId as string,
        userId: user.userId,
      });

      res.status(200).json({
        success: true,
        message: 'Conversation retrieved successfully',
        data: conversation,
      });
    } catch (error) {
      next(error);
    }
  };

  getUserConversations = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = res.locals.user as {
        userId: string;
        role: 'WORKER' | 'RECRUITER';
      };

      const conversations = await this.getUserConversationsUseCase.execute({
        userId: user.userId,
        role: user.role,
      });

      res.status(200).json({
        success: true,
        data: conversations,
      });
    } catch (error) {
      next(error);
    }
  };

  sendMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      const message = await this.sendMessageUseCase.execute({
        conversationId: req.params.conversationId as string,
        senderId: user.userId,
        content: req.body.content,
      });

      res.status(201).json({
        success: true,
        message: 'Message sent successfully',
        data: message,
      });
    } catch (error) {
      next(error);
    }
  };

  getMessageHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      const rawLimit = req.query.limit;
      const rawBefore = req.query.before;

      const limit = typeof rawLimit === 'string' ? Number(rawLimit) : undefined;

      const before = typeof rawBefore === 'string' ? new Date(rawBefore) : undefined;

      if (before && Number.isNaN(before.getTime())) {
        res.status(400).json({
          success: false,
          message: 'Invalid before date',
        });
        return;
      }

      if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 100)) {
        res.status(400).json({
          success: false,
          message: 'Limit must be an integer between 1 and 100',
        });
        return;
      }

      const result = await this.getMessageHistoryUseCase.execute({
        conversationId: req.params.conversationId as string,
        userId: user.userId,
        limit,
        before,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  markMessagesAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      const result = await this.markMessagesAsReadUseCase.execute({
        conversationId: req.params.conversationId as string,
        userId: user.userId,
      });

      res.status(200).json({
        success: true,
        message: 'Messages marked as read',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
