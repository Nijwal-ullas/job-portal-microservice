import { randomBytes } from 'node:crypto';

import { MongoOtpChallengeRepository } from '../../infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from '../../infrastructure/security/OtpService.js';

interface VerifyResetOtpInput {
  email: string;
  otp: string;
}

export class VerifyResetOtp {
  constructor(
    private readonly otpRepository: MongoOtpChallengeRepository,
    private readonly otpService: OtpService
  ) {}

  async execute(input: VerifyResetOtpInput): Promise<string> {
    const email = input.email.trim().toLowerCase();

    const challenge = await this.otpRepository.findByEmailAndPurpose(email, 'PASSWORD_RESET');

    if (!challenge) {
      throw new Error('OTP not found. Please request a new one.');
    }

    if (challenge.expiresAt.getTime() <= Date.now()) {
      await this.otpRepository.deleteByEmailAndPurpose(email, 'PASSWORD_RESET');

      throw new Error('OTP has expired. Please request a new one.');
    }

    if (challenge.attempts >= 5) {
      await this.otpRepository.deleteByEmailAndPurpose(email, 'PASSWORD_RESET');

      throw new Error('Too many incorrect attempts. Please request a new OTP.');
    }

    if (!this.otpService.verify(input.otp, challenge.otpHash)) {
      await this.otpRepository.incrementAttempts(email, 'PASSWORD_RESET');
      throw new Error('Invalid OTP.');
    }

    const resetToken = randomBytes(32).toString('hex');

    await this.otpRepository.save({
      email,
      purpose: 'PASSWORD_RESET',
      otpHash: this.otpService.hash(resetToken),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(),
      pendingRegistration: null,
    });

    return resetToken;
  }
}
