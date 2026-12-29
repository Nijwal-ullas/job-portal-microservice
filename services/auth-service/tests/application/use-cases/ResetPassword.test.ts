import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ResetPassword } from '../../../src/application/use-cases/ResetPassword.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';
import type { RefreshTokenRepository } from '../../../src/domain/repositories/RefreshTokenRepository.js';
import type { PasswordHasher } from '../../../src/application/interfaces/PasswordHasher.js';
import { MongoOtpChallengeRepository } from '../../../src/infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from '../../../src/infrastructure/security/OtpService.js';

describe('ResetPassword', () => {
  const email = 'john@example.com';
  const resetToken = 'valid-reset-token';
  const newPassword = 'newPassword123';

  const challenge = {
    email,
    purpose: 'PASSWORD_RESET',
    otpHash: 'hashed-reset-token',
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    attempts: 0,
    lastSentAt: new Date(),
    pendingRegistration: null,
  };

  let userRepository: UserRepository;
  let refreshTokenRepository: RefreshTokenRepository;
  let otpRepository: MongoOtpChallengeRepository;
  let otpService: OtpService;
  let passwordHasher: PasswordHasher;
  let resetPassword: ResetPassword;

  beforeEach(() => {
    userRepository = {
      updatePassword: vi.fn().mockResolvedValue(true),
      findByEmail: vi.fn().mockResolvedValue({
        id: 'user-123',
        name: 'John Doe',
        email,
        password: 'new-hashed-password',
        role: 'WORKER',
        accountStatus: 'ACTIVE',
      }),
    } as unknown as UserRepository;

    refreshTokenRepository = {
      revokeAllByUserId: vi.fn().mockResolvedValue(undefined),
    } as unknown as RefreshTokenRepository;

    otpRepository = {
      findByEmailAndPurpose: vi.fn().mockResolvedValue(challenge),
      consume: vi.fn().mockResolvedValue(challenge),
      deleteByEmailAndPurpose: vi.fn().mockResolvedValue(undefined),
    } as unknown as MongoOtpChallengeRepository;

    otpService = {
      verify: vi.fn().mockReturnValue(true),
    } as unknown as OtpService;

    passwordHasher = {
      hash: vi.fn().mockResolvedValue('new-hashed-password'),
    } as unknown as PasswordHasher;

    resetPassword = new ResetPassword(
      userRepository,
      refreshTokenRepository,
      otpRepository,
      otpService,
      passwordHasher
    );
  });

  it('should successfully reset password', async () => {
    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword,
      })
    ).resolves.toBeUndefined();

    expect(userRepository.updatePassword).toHaveBeenCalledWith(email, 'new-hashed-password');

    expect(refreshTokenRepository.revokeAllByUserId).toHaveBeenCalledWith('user-123');
  });

  it('should normalize email to lowercase', async () => {
    await resetPassword.execute({
      email: 'JOHN@EXAMPLE.COM',
      resetToken,
      newPassword,
    });

    expect(otpRepository.findByEmailAndPurpose).toHaveBeenCalledWith(email, 'PASSWORD_RESET');

    expect(userRepository.updatePassword).toHaveBeenCalledWith(email, 'new-hashed-password');
  });

  it('should trim whitespace from email', async () => {
    await resetPassword.execute({
      email: '  john@example.com  ',
      resetToken,
      newPassword,
    });

    expect(otpRepository.findByEmailAndPurpose).toHaveBeenCalledWith(email, 'PASSWORD_RESET');
  });

  it('should reject an empty password', async () => {
    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword: '',
      })
    ).rejects.toThrow('Password must contain at least 8 characters.');

    expect(otpRepository.findByEmailAndPurpose).not.toHaveBeenCalled();
  });

  it('should reject a password shorter than eight characters', async () => {
    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword: 'short12',
      })
    ).rejects.toThrow('Password must contain at least 8 characters.');
  });

  it('should accept a password with exactly eight characters', async () => {
    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword: '12345678',
      })
    ).resolves.toBeUndefined();
  });

  it('should reject when reset challenge is not found', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue(null);

    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword,
      })
    ).rejects.toThrow('Invalid or expired password reset token.');
  });

  it('should reject an invalid reset token', async () => {
    vi.mocked(otpService.verify).mockReturnValue(false);

    await expect(
      resetPassword.execute({
        email,
        resetToken: 'wrong-token',
        newPassword,
      })
    ).rejects.toThrow('Invalid or expired password reset token.');
  });

  it('should delete expired reset challenge and reject', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...challenge,
      expiresAt: new Date(Date.now() - 1000),
    } as NonNullable<Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>>);

    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword,
      })
    ).rejects.toThrow('Password reset session expired. Please start again.');

    expect(otpRepository.deleteByEmailAndPurpose).toHaveBeenCalledWith(email, 'PASSWORD_RESET');
  });

  it('should reject when reset token has already been used', async () => {
    vi.mocked(otpRepository.consume).mockResolvedValue(null);

    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword,
      })
    ).rejects.toThrow('Password reset token has already been used.');
  });

  it('should reject when consumed token hash does not match', async () => {
    vi.mocked(otpRepository.consume).mockResolvedValue({
      ...challenge,
      otpHash: 'different-hash',
    } as NonNullable<Awaited<ReturnType<MongoOtpChallengeRepository['consume']>>>);
    vi.mocked(otpService.verify).mockReturnValueOnce(true).mockReturnValueOnce(false);

    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword,
      })
    ).rejects.toThrow('Password reset token has already been used.');
  });

  it('should hash the new password', async () => {
    await resetPassword.execute({
      email,
      resetToken,
      newPassword,
    });

    expect(passwordHasher.hash).toHaveBeenCalledWith(newPassword);
  });

  it('should update password using the hashed password', async () => {
    await resetPassword.execute({
      email,
      resetToken,
      newPassword,
    });

    expect(userRepository.updatePassword).toHaveBeenCalledWith(email, 'new-hashed-password');
  });

  it('should reject when password update returns false', async () => {
    vi.mocked(userRepository.updatePassword).mockResolvedValue(false);

    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword,
      })
    ).rejects.toThrow('Unable to update password. Please try again.');

    expect(refreshTokenRepository.revokeAllByUserId).not.toHaveBeenCalled();
  });

  it('should find user after successful password update', async () => {
    await resetPassword.execute({
      email,
      resetToken,
      newPassword,
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith(email);
  });

  it('should revoke all refresh tokens for the user', async () => {
    await resetPassword.execute({
      email,
      resetToken,
      newPassword,
    });

    expect(refreshTokenRepository.revokeAllByUserId).toHaveBeenCalledWith('user-123');
  });

  it('should propagate password hashing errors', async () => {
    vi.mocked(passwordHasher.hash).mockRejectedValue(new Error('Password hashing failed'));

    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword,
      })
    ).rejects.toThrow('Password hashing failed');
  });

  it('should propagate refresh token revocation errors', async () => {
    vi.mocked(refreshTokenRepository.revokeAllByUserId).mockRejectedValue(
      new Error('Refresh token revocation failed')
    );

    await expect(
      resetPassword.execute({
        email,
        resetToken,
        newPassword,
      })
    ).rejects.toThrow('Refresh token revocation failed');
  });
});
