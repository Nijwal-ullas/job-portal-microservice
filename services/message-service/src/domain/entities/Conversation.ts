export type ConversationStatus = 'ACTIVE' | 'CLOSED';

interface ConversationProps {
  id: string;
  applicationId: string;
  jobId: string;
  workerId: string;
  recruiterId: string;
  lastMessage?: string;
  lastMessageAt?: Date;
  status: ConversationStatus;
  createdAt: Date;
  updatedAt: Date;
}

export class Conversation {
  constructor(private readonly props: ConversationProps) {}

  get id(): string {
    return this.props.id;
  }

  get applicationId(): string {
    return this.props.applicationId;
  }

  get jobId(): string {
    return this.props.jobId;
  }

  get workerId(): string {
    return this.props.workerId;
  }

  get recruiterId(): string {
    return this.props.recruiterId;
  }

  get lastMessage(): string | undefined {
    return this.props.lastMessage;
  }

  get lastMessageAt(): Date | undefined {
    return this.props.lastMessageAt;
  }

  get status(): ConversationStatus {
    return this.props.status;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  updateLastMessage(content: string, sentAt: Date): void {
    this.props.lastMessage = content;
    this.props.lastMessageAt = sentAt;
    this.props.updatedAt = new Date();
  }

  close(): void {
    this.props.status = 'CLOSED';
    this.props.updatedAt = new Date();
  }

  static create(props: {
    id?: string;
    applicationId: string;
    jobId: string;
    workerId: string;
    recruiterId: string;
  }): Conversation {
    const now = new Date();

    return new Conversation({
      ...props,
      id: props.id ?? '',
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    });
  }
}
