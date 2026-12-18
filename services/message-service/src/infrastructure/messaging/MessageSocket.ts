import type { Server, Socket } from 'socket.io';

import type { SendMessage } from '../../application/use-cases/SendMessage.js';
import type { GetMessageHistory } from '../../application/use-cases/GetMessageHistory.js';
import type { MarkMessagesAsRead } from '../../application/use-cases/MarkMessagesAsRead.js';

import type { AuthenticatedSocketUser } from '../../presentation/middlewares/socketAuth.js';
import type { ConversationRepository } from '../../domain/repositories/ConversationRepository.js';

interface MessageHistoryPayload {
  conversationId: string;
  limit?: number;
  before?: string;
}

interface ReadMessagesPayload {
  conversationId: string;
}

interface SendMessagePayload {
  conversationId: string;
  content: string;
}

const connectedUsers = new Map<string, Set<string>>();

export class MessageSocket {
  constructor(
    private readonly io: Server,
    private readonly conversationRepository: ConversationRepository,
    private readonly sendMessageUseCase: SendMessage,
    private readonly getMessageHistoryUseCase: GetMessageHistory,
    private readonly markMessagesAsReadUseCase: MarkMessagesAsRead
  ) {}

  initialize(): void {
    this.io.on('connection', (socket: Socket) => {
      const user = socket.data.user as AuthenticatedSocketUser;

      this.registerUser(user.userId, socket.id);
      socket.join(`user:${user.userId}`);

      socket.emit('connection:success', {
        userId: user.userId,
        message: 'Connected to Message Service',
      });

      socket.on(
        'conversation:join',
        async (conversationId: string, callback?: (result: unknown) => void) => {
          try {
            if (typeof conversationId !== 'string' || !conversationId.trim()) {
              throw new Error('Invalid conversation ID');
            }

            const conversation = await this.conversationRepository.findById(conversationId);

            if (!conversation) {
              throw new Error('Conversation not found');
            }

            const isParticipant =
              conversation.workerId === user.userId || conversation.recruiterId === user.userId;

            if (!isParticipant) {
              throw new Error('You are not a participant in this conversation');
            }

            await socket.join(`conversation:${conversationId}`);

            callback?.({
              success: true,
              message: 'Joined conversation successfully',
            });
          } catch (error) {
            callback?.({
              success: false,
              message: error instanceof Error ? error.message : 'Unable to join conversation',
            });
          }
        }
      );

      socket.on(
        'message:send',
        async (payload: SendMessagePayload, callback?: (result: unknown) => void) => {
          try {
            if (
              !payload ||
              typeof payload.conversationId !== 'string' ||
              typeof payload.content !== 'string'
            ) {
              throw new Error('Invalid message payload');
            }

            const savedMessage = await this.sendMessageUseCase.execute({
              conversationId: payload.conversationId,
              senderId: user.userId,
              content: payload.content,
            });

            const messageData = {
              id: savedMessage.id,
              conversationId: savedMessage.conversationId,
              applicationId: savedMessage.applicationId,
              senderId: savedMessage.senderId,
              receiverId: savedMessage.receiverId,
              content: savedMessage.content,
              status: savedMessage.status,
              createdAt: savedMessage.createdAt,
              updatedAt: savedMessage.updatedAt,
              readAt: savedMessage.readAt,
            };

            this.io.to(`user:${savedMessage.receiverId}`).emit('message:new', messageData);

            socket.emit('message:sent', messageData);

            callback?.({
              success: true,
              data: messageData,
              message: 'Message sent successfully',
            });
          } catch (error) {
            callback?.({
              success: false,
              message: error instanceof Error ? error.message : 'Unable to send message',
            });
          }
        }
      );

      socket.on(
        'message:history',
        async (payload: MessageHistoryPayload, callback?: (result: unknown) => void) => {
          try {
            if (!payload || typeof payload.conversationId !== 'string') {
              throw new Error('Invalid conversation ID');
            }

            const result = await this.getMessageHistoryUseCase.execute({
              conversationId: payload.conversationId,
              userId: user.userId,
              limit: payload.limit,
              before: payload.before ? new Date(payload.before) : undefined,
            });

            callback?.({
              success: true,
              data: result,
            });
          } catch (error) {
            callback?.({
              success: false,
              message: error instanceof Error ? error.message : 'Unable to load messages',
            });
          }
        }
      );

      socket.on(
        'message:read',
        async (payload: ReadMessagesPayload, callback?: (result: unknown) => void) => {
          try {
            if (!payload || typeof payload.conversationId !== 'string') {
              throw new Error('Invalid conversation ID');
            }

            const result = await this.markMessagesAsReadUseCase.execute({
              conversationId: payload.conversationId,
              userId: user.userId,
            });

            const conversationRoom = `conversation:${payload.conversationId}`;

            socket.to(conversationRoom).emit('message:read', {
              conversationId: payload.conversationId,
              readerId: user.userId,
              updatedCount: result,
            });

            callback?.({
              success: true,
              data: { updatedCount: result },
            });
          } catch (error) {
            callback?.({
              success: false,
              message: error instanceof Error ? error.message : 'Unable to mark messages as read',
            });
          }
        }
      );

      socket.on('disconnect', () => {
        this.unregisterUser(user.userId, socket.id);
      });
    });
  }

  private registerUser(userId: string, socketId: string): void {
    const sockets = connectedUsers.get(userId) ?? new Set<string>();

    sockets.add(socketId);
    connectedUsers.set(userId, sockets);
  }

  private unregisterUser(userId: string, socketId: string): void {
    const sockets = connectedUsers.get(userId);

    if (!sockets) return;

    sockets.delete(socketId);

    if (sockets.size === 0) {
      connectedUsers.delete(userId);
    }
  }
}
