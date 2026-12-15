import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import { MongoOtpChallengeRepository } from '../../infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from '../../infrastructure/security/OtpService.js';
import { EmailService } from '../../infrastructure/email/EmailService.js';

export class ForgotPassword {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly otpRepository: MongoOtpChallengeRepository,
    private readonly otpService: OtpService,
    private readonly emailService: EmailService
  ) {}

  async execute(emailInput: string): Promise<void> {
    const email = emailInput.trim().toLowerCase();

    const user = await this.userRepository.findByEmail(email);

    if (!user) return;

    const existingChallenge = await this.otpRepository.findByEmailAndPurpose(
      email,
      'PASSWORD_RESET'
    );

    if (
      existingChallenge &&
      existingChallenge.pendingRegistration &&
      Date.now() - existingChallenge.lastSentAt.getTime() < 60_000
    ) {
      throw new Error('Please wait before requesting another OTP.');
    }

    if (existingChallenge && Date.now() - existingChallenge.lastSentAt.getTime() < 60_000) {
      throw new Error('Please wait 60 seconds before requesting another OTP.');
    }

    const otp = this.otpService.generate();

    await this.otpRepository.save({
      email,
      purpose: 'PASSWORD_RESET',
      otpHash: this.otpService.hash(otp),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(),
      pendingRegistration: null,
    });

    await this.emailService.sendOtpEmail(email, otp, 'PASSWORD_RESET');
  }
}
