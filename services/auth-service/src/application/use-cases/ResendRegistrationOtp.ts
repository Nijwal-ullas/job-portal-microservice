import { MongoOtpChallengeRepository } from '../../infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from '../../infrastructure/security/OtpService.js';
import { EmailService } from '../../infrastructure/email/EmailService.js';

export class ResendRegistrationOtp {
  constructor(
    private readonly otpRepository: MongoOtpChallengeRepository,
    private readonly otpService: OtpService,
    private readonly emailService: EmailService
  ) {}

  async execute(emailInput: string): Promise<void> {
    const email = emailInput.trim().toLowerCase();

    const challenge = await this.otpRepository.findByEmailAndPurpose(email, 'REGISTRATION');

    if (!challenge?.pendingRegistration) {
      throw new Error('Registration session not found. Please register again.');
    }

    if (Date.now() - challenge.lastSentAt.getTime() < 60_000) {
      throw new Error('Please wait 60 seconds before requesting another OTP.');
    }

    const otp = this.otpService.generate();

    await this.otpRepository.save({
      email,
      purpose: 'REGISTRATION',
      otpHash: this.otpService.hash(otp),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(),
      pendingRegistration: challenge.pendingRegistration,
    });

    await this.emailService.sendOtpEmail(email, otp, 'REGISTRATION');
  }
}
