import { connect, type Channel, type ChannelModel } from 'amqplib';

export class RabbitMQConnection {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;

  async connect(): Promise<Channel> {
    if (this.channel) {
      return this.channel;
    }

    const rabbitMQUrl = process.env.RABBITMQ_URL;

    if (!rabbitMQUrl) {
      throw new Error('RABBITMQ_URL is not configured');
    }

    this.connection = await connect(rabbitMQUrl);

    this.channel = await this.connection.createChannel();

    await this.channel.assertExchange('jobportal.events', 'topic', { durable: true });

    console.log('Notification Service: RabbitMQ connected successfully');

    return this.channel;
  }

  getChannel(): Channel {
    if (!this.channel) {
      throw new Error('RabbitMQ channel is not initialized');
    }

    return this.channel;
  }

  async close(): Promise<void> {
    if (this.channel) {
      await this.channel.close();
      this.channel = null;
    }

    if (this.connection) {
      await this.connection.close();
      this.connection = null;
    }
  }
}
