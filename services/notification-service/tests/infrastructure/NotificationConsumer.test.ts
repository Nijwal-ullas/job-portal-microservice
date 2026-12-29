import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import type { Channel, ConsumeMessage } from 'amqplib';

import { NotificationConsumer } from '../../src/infrastructure/clients/NotificationConsumer.js';
import type { CreateNotification } from '../../src/application/use-cases/CreateNotification.js';
import type { NotificationSocket } from '../../src/infrastructure/clients/NotificationSocket.js';

describe('NotificationConsumer', () => {
  let channel: Channel;
  let createNotification: CreateNotification;
  let notificationSocket: NotificationSocket;
  let consumer: NotificationConsumer;

  let messageHandler: ((message: ConsumeMessage | null) => void) | undefined;

  const event = {
    eventId: 'event-123',
    notifications: [
      {
        userId: 'user-123',
        title: 'New application',
        message: 'Someone applied for your job.',
        type: 'NEW_APPLICATION' as const,
      },
    ],
  };

  const savedNotification = {
    id: 'notification-123',
    eventId: 'event-123',
    userId: 'user-123',
    title: 'New application',
    message: 'Someone applied for your job.',
    type: 'NEW_APPLICATION' as const,
    isRead: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const createMessage = (content: string): ConsumeMessage =>
    ({
      content: Buffer.from(content),
      fields: {},
      properties: {},
    }) as ConsumeMessage;

  beforeEach(() => {
    messageHandler = undefined;

    channel = {
      assertExchange: vi.fn().mockResolvedValue(undefined),
      assertQueue: vi.fn().mockResolvedValue(undefined),
      bindQueue: vi.fn().mockResolvedValue(undefined),
      prefetch: vi.fn().mockResolvedValue(undefined),
      consume: vi.fn().mockImplementation((_queue, handler) => {
        messageHandler = handler;
        return Promise.resolve({ consumerTag: 'consumer-123' });
      }),
      ack: vi.fn(),
      nack: vi.fn(),
    } as unknown as Channel;

    createNotification = {
      execute: vi.fn().mockResolvedValue(savedNotification),
    } as unknown as CreateNotification;

    notificationSocket = {
      emitNotification: vi.fn(),
    } as unknown as NotificationSocket;

    consumer = new NotificationConsumer(channel, createNotification, notificationSocket);

    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const initializeConsumer = async () => {
    await consumer.initialize();
  };

  const deliverMessage = async (content: string) => {
    if (!messageHandler) {
      throw new Error('Consumer has not been initialized');
    }

    messageHandler(createMessage(content));

    // Wait for the asynchronous message handler to complete.
    await new Promise((resolve) => setTimeout(resolve, 0));
  };

  it('should configure RabbitMQ queues, exchange and prefetch', async () => {
    await initializeConsumer();

    expect(channel.assertExchange).toHaveBeenCalledWith('jobportal.events.dlx', 'direct', {
      durable: true,
    });

    expect(channel.assertQueue).toHaveBeenCalledWith('jobportal.notification.dlq', {
      durable: true,
    });

    expect(channel.assertQueue).toHaveBeenCalledWith('jobportal.notification.queue', {
      durable: true,
      deadLetterExchange: 'jobportal.events.dlx',
      deadLetterRoutingKey: 'notification.failed',
    });

    expect(channel.bindQueue).toHaveBeenCalledWith(
      'jobportal.notification.dlq',
      'jobportal.events.dlx',
      'notification.failed'
    );

    expect(channel.bindQueue).toHaveBeenCalledWith(
      'jobportal.notification.queue',
      'jobportal.events',
      'notification.#'
    );

    expect(channel.prefetch).toHaveBeenCalledWith(10);
  });

  it('should consume messages with manual acknowledgement enabled', async () => {
    await initializeConsumer();

    expect(channel.consume).toHaveBeenCalledWith(
      'jobportal.notification.queue',
      expect.any(Function),
      { noAck: false }
    );
  });

  it('should save and emit a valid notification event', async () => {
    await initializeConsumer();

    await deliverMessage(JSON.stringify(event));

    expect(createNotification.execute).toHaveBeenCalledWith({
      eventId: 'event-123',
      userId: 'user-123',
      senderId: undefined,
      title: 'New application',
      message: 'Someone applied for your job.',
      type: 'NEW_APPLICATION',
      referenceType: undefined,
      referenceId: undefined,
      isRead: false,
      metadata: undefined,
    });

    expect(notificationSocket.emitNotification).toHaveBeenCalledWith('user-123', savedNotification);
  });

  it('should acknowledge a successfully processed event', async () => {
    await initializeConsumer();

    const message = createMessage(JSON.stringify(event));

    messageHandler?.(message);

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(channel.ack).toHaveBeenCalledWith(message);
    expect(channel.nack).not.toHaveBeenCalled();
  });

  it('should process multiple notifications in one event', async () => {
    await initializeConsumer();

    const multipleNotifications = {
      eventId: 'event-456',
      notifications: [
        event.notifications[0],
        {
          userId: 'user-456',
          title: 'Application update',
          message: 'Your application status changed.',
          type: 'APPLICATION_STATUS_CHANGED' as const,
        },
      ],
    };

    await deliverMessage(JSON.stringify(multipleNotifications));

    expect(createNotification.execute).toHaveBeenCalledTimes(2);
    expect(notificationSocket.emitNotification).toHaveBeenCalledTimes(2);

    expect(notificationSocket.emitNotification).toHaveBeenCalledWith('user-123', savedNotification);

    expect(notificationSocket.emitNotification).toHaveBeenCalledWith('user-456', savedNotification);
  });

  it('should reject invalid JSON without requeueing', async () => {
    await initializeConsumer();

    const message = createMessage('invalid-json');

    messageHandler?.(message);

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(channel.nack).toHaveBeenCalledWith(message, false, false);
    expect(createNotification.execute).not.toHaveBeenCalled();
  });

  it('should reject an event with a missing eventId', async () => {
    await initializeConsumer();

    await deliverMessage(
      JSON.stringify({
        notifications: event.notifications,
      })
    );

    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);

    expect(createNotification.execute).not.toHaveBeenCalled();
  });

  it('should reject an event with an empty notifications array', async () => {
    await initializeConsumer();

    await deliverMessage(
      JSON.stringify({
        eventId: 'event-123',
        notifications: [],
      })
    );

    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);

    expect(createNotification.execute).not.toHaveBeenCalled();
  });

  it('should reject the event when notification creation fails', async () => {
    vi.mocked(createNotification.execute).mockRejectedValue(
      new Error('Database connection failed')
    );

    await initializeConsumer();

    await deliverMessage(JSON.stringify(event));

    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);

    expect(notificationSocket.emitNotification).not.toHaveBeenCalled();
  });

  it('should reject the event when socket emission fails', async () => {
    vi.mocked(notificationSocket.emitNotification).mockImplementation(() => {
      throw new Error('Socket delivery failed');
    });

    await initializeConsumer();

    await deliverMessage(JSON.stringify(event));

    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
  });

  it('should ignore null messages from the RabbitMQ consumer callback', async () => {
    await initializeConsumer();

    messageHandler?.(null);

    expect(createNotification.execute).not.toHaveBeenCalled();
    expect(channel.ack).not.toHaveBeenCalled();
    expect(channel.nack).not.toHaveBeenCalled();
  });
});
