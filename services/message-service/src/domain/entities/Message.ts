export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ';

interface MessageProps {
  id: string;
  conversationId: string;
  applicationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  status: MessageStatus;
  createdAt: Date;
  updatedAt: Date;
  readAt?: Date;
}

export class Message {
  constructor(private readonly props: MessageProps) {}

  get id(): string {
    return this.props.id;
  }

  get conversationId(): string {
    return this.props.conversationId;
  }

  get applicationId(): string {
    return this.props.applicationId;
  }

  get senderId(): string {
    return this.props.senderId;
  }

  get receiverId(): string {
    return this.props.receiverId;
  }

  get content(): string {
    return this.props.content;
  }

  get status(): MessageStatus {
    return this.props.status;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  get readAt(): Date | undefined {
    return this.props.readAt;
  }

  static create(
    props: Omit<MessageProps, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'readAt'> & {
      id?: string;
    }
  ): Message {
    const now = new Date();

    return new Message({
      ...props,
      id: props.id ?? '',
      status: 'SENT',
      createdAt: now,
      updatedAt: now,
    });
  }

  markAsRead(): void {
    if (this.props.status === 'READ') {
      return;
    }

    this.props.status = 'READ';
    this.props.readAt = new Date();
    this.props.updatedAt = new Date();
  }

  markAsDelivered(): void {
    if (this.props.status === 'SENT') {
      this.props.status = 'DELIVERED';
      this.props.updatedAt = new Date();
    }
  }
}
