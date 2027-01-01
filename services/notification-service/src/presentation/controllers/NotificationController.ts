import type { Request, Response, NextFunction } from 'express';

import type { GetNotifications } from '../../application/use-cases/GetNotifications.js';
import type { GetUnreadCount } from '../../application/use-cases/GetUnreadCount.js';
import type { MarkNotificationAsRead } from '../../application/use-cases/MarkNotificationAsRead.js';
import type { MarkAllNotificationsAsRead } from '../../application/use-cases/MarkAllNotificationsAsRead.js';
import type { DeleteNotification } from '../../application/use-cases/DeleteNotification.js';
import type { MarkConversationMessagesAsRead } from '../../application/use-cases/MarkConversationMessagesAsRead.js';

export class NotificationController {
  constructor(
    private readonly getNotificationsUseCase: GetNotifications,
    private readonly getUnreadCountUseCase: GetUnreadCount,
    private readonly markNotificationAsReadUseCase: MarkNotificationAsRead,
    private readonly markAllNotificationsAsReadUseCase: MarkAllNotificationsAsRead,
    private readonly deleteNotificationUseCase: DeleteNotification,
    private readonly markConversationMessagesAsReadUseCase: MarkConversationMessagesAsRead
  ) {}

  getNotifications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      const rawPage = req.query.page;
      const rawLimit = req.query.limit;

      const page = rawPage === undefined ? 1 : Number(rawPage);
      const limit = rawLimit === undefined ? 20 : Number(rawLimit);

      if (!Number.isInteger(page) || page < 1) {
        res.status(400).json({
          success: false,
          message: 'Page must be a positive integer',
        });
        return;
      }

      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        res.status(400).json({
          success: false,
          message: 'Limit must be an integer between 1 and 100',
        });
        return;
      }

      const result = await this.getNotificationsUseCase.execute(user.userId, page, limit);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  getUnreadCount = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      const count = await this.getUnreadCountUseCase.execute(user.userId);

      res.status(200).json({
        success: true,
        data: { unreadCount: count },
      });
    } catch (error) {
      next(error);
    }
  };

  markNotificationAsRead = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      const notification = await this.markNotificationAsReadUseCase.execute(
        req.params.notificationId as string,
        user.userId
      );

      res.status(200).json({
        success: true,
        message: 'Notification marked as read',
        data: notification,
      });
    } catch (error) {
      next(error);
    }
  };

  markAllNotificationsAsRead = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      await this.markAllNotificationsAsReadUseCase.execute(user.userId);

      res.status(200).json({
        success: true,
        message: 'All notifications marked as read',
      });
    } catch (error) {
      next(error);
    }
  };

  deleteNotification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      await this.deleteNotificationUseCase.execute(
        req.params.notificationId as string,
        user.userId
      );

      res.status(200).json({
        success: true,
        message: 'Notification deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  markConversationMessagesAsRead = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      const modifiedCount = await this.markConversationMessagesAsReadUseCase.execute(
        req.params.conversationId as string,
        user.userId
      );

      res.status(200).json({
        success: true,
        message: 'Conversation message notifications marked as read',
        data: { modifiedCount },
      });
    } catch (error) {
      next(error);
    }
  };
}
