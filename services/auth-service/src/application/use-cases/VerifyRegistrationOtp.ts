import { User } from '../../domain/entities/User.js';
import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import { MongoOtpChallengeRepository } from '../../infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from '../../infrastructure/security/OtpService.js';

interface VerifyRegistrationOtpInput {
  email: string;
  otp: string;
}

export class VerifyRegistrationOtp {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly otpRepository: MongoOtpChallengeRepository,
    private readonly otpService: OtpService
  ) {}

  async execute(input: VerifyRegistrationOtpInput): Promise<User> {
    const email = input.email.trim().toLowerCase();

    const challenge = await this.otpRepository.findByEmailAndPurpose(email, 'REGISTRATION');

    if (!challenge) {
      throw new Error('OTP not found. Please register again.');
    }

    if (challenge.expiresAt.getTime() <= Date.now()) {
      await this.otpRepository.deleteByEmailAndPurpose(email, 'REGISTRATION');
      throw new Error('OTP has expired. Please request a new one.');
    }

    if (challenge.attempts >= 5) {
      await this.otpRepository.deleteByEmailAndPurpose(email, 'REGISTRATION');
      throw new Error('Too many incorrect attempts. Please register again.');
    }

    if (!this.otpService.verify(input.otp, challenge.otpHash)) {
      await this.otpRepository.incrementAttempts(email, 'REGISTRATION');
      throw new Error('Invalid OTP.');
    }

    const pending = challenge.pendingRegistration;

    if (!pending) {
      throw new Error('Pending registration details not found.');
    }

    const existingUser = await this.userRepository.findByEmail(email);

    if (existingUser) {
      await this.otpRepository.deleteByEmailAndPurpose(email, 'REGISTRATION');
      throw new Error('Email already registered.');
    }

    const consumedChallenge = await this.otpRepository.consume(email, 'REGISTRATION');

    if (!consumedChallenge) {
      throw new Error('OTP has already been used. Please register again.');
    }

    const user = User.create({
      id: crypto.randomUUID(),
      name: pending.name,
      email,
      password: pending.password,
      role: pending.role,
    });

    return this.userRepository.save(user);
  }
}
