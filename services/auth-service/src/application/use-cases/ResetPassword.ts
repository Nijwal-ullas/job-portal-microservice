import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import type { RefreshTokenRepository } from '../../domain/repositories/RefreshTokenRepository.js';
import type { PasswordHasher } from '../interfaces/PasswordHasher.js';

import { MongoOtpChallengeRepository } from '../../infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from '../../infrastructure/security/OtpService.js';

interface ResetPasswordInput {
  email: string;
  resetToken: string;
  newPassword: string;
}

export class ResetPassword {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly otpRepository: MongoOtpChallengeRepository,
    private readonly otpService: OtpService,
    private readonly passwordHasher: PasswordHasher
  ) {}

  async execute(input: ResetPasswordInput): Promise<void> {
    const email = input.email.trim().toLowerCase();

    if (!input.newPassword || input.newPassword.length < 8) {
      throw new Error('Password must contain at least 8 characters.');
    }

    const challenge = await this.otpRepository.findByEmailAndPurpose(email, 'PASSWORD_RESET');

    if (!challenge || !this.otpService.verify(input.resetToken, challenge.otpHash)) {
      throw new Error('Invalid or expired password reset token.');
    }

    if (challenge.expiresAt.getTime() <= Date.now()) {
      await this.otpRepository.deleteByEmailAndPurpose(email, 'PASSWORD_RESET');

      throw new Error('Password reset session expired. Please start again.');
    }

    const consumed = await this.otpRepository.consume(email, 'PASSWORD_RESET');

    if (!consumed || !this.otpService.verify(input.resetToken, consumed.otpHash)) {
      throw new Error('Password reset token has already been used.');
    }

    const hashedPassword = await this.passwordHasher.hash(input.newPassword);

    const updated = await this.userRepository.updatePassword(email, hashedPassword);

    if (!updated) {
      throw new Error('Unable to update password. Please try again.');
    }

    const user = await this.userRepository.findByEmail(email);

    if (user) {
      await this.refreshTokenRepository.revokeAllByUserId(user.id);
    }
  }
}
