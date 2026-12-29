import { describe, expect, it, vi } from 'vitest';
import type { Server, Socket } from 'socket.io';
import { NotificationSocket } from '../../src/infrastructure/clients/NotificationSocket.js';

describe('NotificationSocket', () => {
  const createSocket = () => {
    const socket = {
      data: {
        user: {
          userId: 'user-123',
          role: 'WORKER',
        },
      },
      join: vi.fn(),
      emit: vi.fn(),
      on: vi.fn(),
    };

    return socket;
  };

  const createIo = () => {
    const io = {
      on: vi.fn(),
      to: vi.fn().mockReturnValue({
        emit: vi.fn(),
      }),
    };

    return io;
  };

  it('should register a connection listener during initialization', () => {
    const io = createIo();
    const notificationSocket = new NotificationSocket(io as unknown as Server);

    notificationSocket.initialize();

    expect(io.on).toHaveBeenCalledWith('connection', expect.any(Function));
  });

  it('should join the connected user to their private room', () => {
    const io = createIo();
    const socket = createSocket();

    const notificationSocket = new NotificationSocket(io as unknown as Server);
    notificationSocket.initialize();

    const connectionHandler = io.on.mock.calls[0][1] as (socket: Socket) => void;

    connectionHandler(socket as unknown as Socket);

    expect(socket.join).toHaveBeenCalledWith('user:user-123');
  });

  it('should emit connection success to the connected user', () => {
    const io = createIo();
    const socket = createSocket();

    const notificationSocket = new NotificationSocket(io as unknown as Server);
    notificationSocket.initialize();

    const connectionHandler = io.on.mock.calls[0][1] as (socket: Socket) => void;

    connectionHandler(socket as unknown as Socket);

    expect(socket.emit).toHaveBeenCalledWith('connection:success', {
      userId: 'user-123',
      message: 'Connected to Notification Service',
    });
  });

  it('should register a disconnect listener', () => {
    const io = createIo();
    const socket = createSocket();

    const notificationSocket = new NotificationSocket(io as unknown as Server);
    notificationSocket.initialize();

    const connectionHandler = io.on.mock.calls[0][1] as (socket: Socket) => void;

    connectionHandler(socket as unknown as Socket);

    expect(socket.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
  });

  it('should emit notifications to the correct user room', () => {
    const io = createIo();
    const notificationSocket = new NotificationSocket(io as unknown as Server);

    const notification = {
      id: 'notification-123',
      userId: 'user-123',
      title: 'New application',
      message: 'Your application was submitted',
    };

    notificationSocket.emitNotification('user-123', notification);

    expect(io.to).toHaveBeenCalledWith('user:user-123');

    const room = io.to.mock.results[0].value;

    expect(room.emit).toHaveBeenCalledWith('notification:new', notification);
  });

  it('should not send notifications to another user room', () => {
    const io = createIo();
    const notificationSocket = new NotificationSocket(io as unknown as Server);

    notificationSocket.emitNotification('user-456', {
      id: 'notification-456',
    });

    expect(io.to).toHaveBeenCalledWith('user:user-456');
    expect(io.to).not.toHaveBeenCalledWith('user:user-123');
  });
});
