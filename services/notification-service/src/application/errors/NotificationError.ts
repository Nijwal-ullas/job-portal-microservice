export class NotificationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);

    this.name = 'NotificationError';

    Object.setPrototypeOf(this, NotificationError.prototype);
  }
}
