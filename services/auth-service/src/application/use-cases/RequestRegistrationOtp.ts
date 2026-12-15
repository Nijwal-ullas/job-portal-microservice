import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import type { PasswordHasher } from '../interfaces/PasswordHasher.js';
import { MongoOtpChallengeRepository } from '../../infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from '../../infrastructure/security/OtpService.js';
import { EmailService } from '../../infrastructure/email/EmailService.js';

interface RequestRegistrationOtpInput {
  name: string;
  email: string;
  password: string;
  role: 'WORKER' | 'RECRUITER';
}

export class RequestRegistrationOtp {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly otpRepository: MongoOtpChallengeRepository,
    private readonly otpService: OtpService,
    private readonly emailService: EmailService
  ) {}

  async execute(input: RequestRegistrationOtpInput): Promise<void> {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();

    if (!name || !email || !input.password) {
      throw new Error('Name, email and password are required');
    }

    if (!['WORKER', 'RECRUITER'].includes(input.role)) {
      throw new Error('Invalid registration role');
    }

    if (input.password.length < 8) {
      throw new Error('Password must contain at least 8 characters');
    }

    const existingUser = await this.userRepository.findByEmail(email);

    if (existingUser) {
      throw new Error('Email already registered');
    }

    const existingChallenge = await this.otpRepository.findByEmailAndPurpose(email, 'REGISTRATION');

    if (existingChallenge && Date.now() - existingChallenge.lastSentAt.getTime() < 60_000) {
      throw new Error('Please wait 60 seconds before requesting another OTP');
    }

    const hashedPassword = await this.passwordHasher.hash(input.password);
    const otp = this.otpService.generate();

    await this.otpRepository.save({
      email,
      purpose: 'REGISTRATION',
      otpHash: this.otpService.hash(otp),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(),
      pendingRegistration: {
        name,
        password: hashedPassword,
        role: input.role,
      },
    });

    try {
      await this.emailService.sendOtpEmail(email, otp, 'REGISTRATION');
    } catch (error) {
      await this.otpRepository.deleteByEmailAndPurpose(email, 'REGISTRATION');

      console.error('Registration OTP email error:', error);
    }
  }
}
