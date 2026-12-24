import amqp from 'amqplib';

import type {
  NotificationMessage,
  NotificationPublisher,
} from '../../application/interfaces/NotificationPublisher.js';

export class RabbitMQNotificationPublisher implements NotificationPublisher {
  private connection: Awaited<ReturnType<typeof amqp.connect>> | null = null;

  private channel: Awaited<
    ReturnType<NonNullable<typeof this.connection>['createConfirmChannel']>
  > | null = null;

  async connect(): Promise<void> {
    const rabbitMQUrl = process.env.RABBITMQ_URL;

    if (!rabbitMQUrl) {
      throw new Error('RABBITMQ_URL is not configured');
    }

    this.connection = await amqp.connect(rabbitMQUrl);
    this.channel = await this.connection.createConfirmChannel();

    await this.channel.assertExchange('jobportal.events', 'topic', { durable: true });

    console.log('Profile Service: RabbitMQ connected successfully');
  }

  async publish(eventId: string, notifications: NotificationMessage[]): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ publisher is not connected');
    }

    const payload = {
      eventId,
      notifications,
    };

    this.channel.publish(
      'jobportal.events',
      'notification.profile',
      Buffer.from(JSON.stringify(payload)),
      {
        persistent: true,
        contentType: 'application/json',
      }
    );

    await this.channel.waitForConfirms();
  }

  async close(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }
}
