import type { Server, Socket } from 'socket.io';
import type { AuthenticatedSocketUser } from '../../presentation/middlewares/socketAuth.js';

export class NotificationSocket {
  constructor(private readonly io: Server) {}

  initialize(): void {
    this.io.on('connection', (socket: Socket) => {
      const user = socket.data.user as AuthenticatedSocketUser;

      socket.join(`user:${user.userId}`);

      socket.emit('connection:success', {
        userId: user.userId,
        message: 'Connected to Notification Service',
      });

      socket.on('disconnect', () => {
        console.log(`Notification socket disconnected: ${user.userId}`);
      });
    });
  }

  emitNotification(userId: string, notification: unknown): void {
    this.io.to(`user:${userId}`).emit('notification:new', notification);
  }
}
