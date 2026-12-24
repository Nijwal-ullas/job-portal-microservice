import type { Channel, ConsumeMessage } from 'amqplib';

import type { CreateNotification } from '../../application/use-cases/CreateNotification.js';
import type { NotificationSocket } from './NotificationSocket.js';

import type {
  NotificationReferenceType,
  NotificationType,
} from '../../domain/entities/Notification.js';

interface NotificationMessage {
  eventId: string;
  notifications: {
    userId: string;
    senderId?: string;
    title: string;
    message: string;
    type: NotificationType;
    referenceType?: NotificationReferenceType;
    referenceId?: string;
    metadata?: Record<string, unknown>;
  }[];
}

export class NotificationConsumer {
  private readonly queueName = 'jobportal.notification.queue';

  private readonly deadLetterExchange = 'jobportal.events.dlx';

  private readonly deadLetterQueue = 'jobportal.notification.dlq';

  constructor(
    private readonly channel: Channel,
    private readonly createNotificationUseCase: CreateNotification,
    private readonly notificationSocket: NotificationSocket
  ) {}

  async initialize(): Promise<void> {
    await this.channel.assertExchange(this.deadLetterExchange, 'direct', { durable: true });

    await this.channel.assertQueue(this.deadLetterQueue, {
      durable: true,
    });

    await this.channel.bindQueue(
      this.deadLetterQueue,
      this.deadLetterExchange,
      'notification.failed'
    );

    await this.channel.assertQueue(this.queueName, {
      durable: true,
      deadLetterExchange: this.deadLetterExchange,
      deadLetterRoutingKey: 'notification.failed',
    });

    await this.channel.bindQueue(this.queueName, 'jobportal.events', 'notification.#');

    await this.channel.prefetch(10);

    await this.channel.consume(
      this.queueName,
      (message) => {
        if (message) {
          void this.handleMessage(message);
        }
      },
      { noAck: false }
    );

    console.log('Notification Service: RabbitMQ consumer initialized');
  }

  private async handleMessage(message: ConsumeMessage): Promise<void> {
    try {
      const event = JSON.parse(message.content.toString()) as NotificationMessage;

      if (
        !event.eventId ||
        !Array.isArray(event.notifications) ||
        event.notifications.length === 0
      ) {
        throw new Error('Invalid notification event payload');
      }

      for (const notification of event.notifications) {
        const savedNotification = await this.createNotificationUseCase.execute({
          eventId: event.eventId,
          userId: notification.userId,
          senderId: notification.senderId,
          title: notification.title,
          message: notification.message,
          type: notification.type,
          referenceType: notification.referenceType,
          referenceId: notification.referenceId,
          isRead: false,
          metadata: notification.metadata,
        });

        this.notificationSocket.emitNotification(notification.userId, savedNotification);
      }

      this.channel.ack(message);
    } catch (error) {
      console.error('Notification event processing failed:', error);

      this.channel.nack(message, false, false);
    }
  }
}
