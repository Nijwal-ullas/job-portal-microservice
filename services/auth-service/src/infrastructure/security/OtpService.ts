import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

export class OtpService {
  private readonly secret: string;

  constructor() {
    const secret = process.env.OTP_HASH_SECRET;

    if (!secret || secret.length < 32) {
      throw new Error('OTP_HASH_SECRET must be configured with at least 32 characters.');
    }

    this.secret = secret;
  }

  generate(): string {
    return randomInt(100000, 1000000).toString();
  }

  hash(otp: string): string {
    return createHmac('sha256', this.secret).update(otp).digest('hex');
  }

  verify(otp: string, storedHash: string): boolean {
    const otpHash = Buffer.from(this.hash(otp), 'hex');
    const savedHash = Buffer.from(storedHash, 'hex');

    return otpHash.length === savedHash.length && timingSafeEqual(otpHash, savedHash);
  }
}
