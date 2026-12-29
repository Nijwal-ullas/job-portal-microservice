import { describe, it, expect, vi, beforeEach } from 'vitest';

import { VerifyResetOtp } from '../../../src/application/use-cases/VerifyResetOtp.js';
import { MongoOtpChallengeRepository } from '../../../src/infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from '../../../src/infrastructure/security/OtpService.js';

describe('VerifyResetOtp', () => {
  const email = 'john@example.com';
  const otp = '123456';

  const challenge = {
    email,
    purpose: 'PASSWORD_RESET',
    otpHash: 'hashed-otp',
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    attempts: 0,
    lastSentAt: new Date(),
    pendingRegistration: null,
  };

  let otpRepository: MongoOtpChallengeRepository;
  let otpService: OtpService;
  let verifyResetOtp: VerifyResetOtp;

  beforeEach(() => {
    otpRepository = {
      findByEmailAndPurpose: vi.fn().mockResolvedValue(challenge),
      deleteByEmailAndPurpose: vi.fn().mockResolvedValue(undefined),
      incrementAttempts: vi.fn().mockResolvedValue(undefined),
      save: vi.fn().mockResolvedValue(undefined),
    } as unknown as MongoOtpChallengeRepository;

    otpService = {
      verify: vi.fn().mockReturnValue(true),
      hash: vi.fn().mockReturnValue('hashed-reset-token'),
    } as unknown as OtpService;

    verifyResetOtp = new VerifyResetOtp(otpRepository, otpService);
  });

  it('should successfully verify a valid OTP and return a reset token', async () => {
    const resetToken = await verifyResetOtp.execute({
      email,
      otp,
    });

    expect(resetToken).toMatch(/^[a-f0-9]{64}$/);
  });

  it('should normalize email to lowercase', async () => {
    await verifyResetOtp.execute({
      email: 'JOHN@EXAMPLE.COM',
      otp,
    });

    expect(otpRepository.findByEmailAndPurpose).toHaveBeenCalledWith(email, 'PASSWORD_RESET');
  });

  it('should trim whitespace from email', async () => {
    await verifyResetOtp.execute({
      email: '  john@example.com  ',
      otp,
    });

    expect(otpRepository.findByEmailAndPurpose).toHaveBeenCalledWith(email, 'PASSWORD_RESET');
  });

  it('should reject when OTP challenge is not found', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue(null);

    await expect(verifyResetOtp.execute({ email, otp })).rejects.toThrow(
      'OTP not found. Please request a new one.'
    );
  });

  it('should delete expired challenge and reject', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...challenge,
      expiresAt: new Date(Date.now() - 1000),
    } as NonNullable<Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>>);

    await expect(verifyResetOtp.execute({ email, otp })).rejects.toThrow(
      'OTP has expired. Please request a new one.'
    );

    expect(otpRepository.deleteByEmailAndPurpose).toHaveBeenCalledWith(email, 'PASSWORD_RESET');
  });

  it('should delete challenge after five or more attempts', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...challenge,
      attempts: 5,
    } as NonNullable<Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>>);

    await expect(verifyResetOtp.execute({ email, otp })).rejects.toThrow(
      'Too many incorrect attempts. Please request a new OTP.'
    );

    expect(otpRepository.deleteByEmailAndPurpose).toHaveBeenCalledWith(email, 'PASSWORD_RESET');
  });

  it('should increment attempts when OTP is incorrect', async () => {
    vi.mocked(otpService.verify).mockReturnValue(false);

    await expect(verifyResetOtp.execute({ email, otp: 'wrong-otp' })).rejects.toThrow(
      'Invalid OTP.'
    );

    expect(otpRepository.incrementAttempts).toHaveBeenCalledWith(email, 'PASSWORD_RESET');
  });

  it('should verify the entered OTP against the stored hash', async () => {
    await verifyResetOtp.execute({ email, otp });

    expect(otpService.verify).toHaveBeenCalledWith(otp, 'hashed-otp');
  });

  it('should generate a 64-character hexadecimal reset token', async () => {
    const resetToken = await verifyResetOtp.execute({ email, otp });

    expect(resetToken).toMatch(/^[a-f0-9]{64}$/);
    expect(resetToken).toHaveLength(64);
  });

  it('should hash the generated reset token', async () => {
    const resetToken = await verifyResetOtp.execute({ email, otp });

    expect(otpService.hash).toHaveBeenCalledWith(resetToken);
  });

  it('should save the new password reset challenge', async () => {
    const resetToken = await verifyResetOtp.execute({ email, otp });

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        email,
        purpose: 'PASSWORD_RESET',
        otpHash: 'hashed-reset-token',
        attempts: 0,
        pendingRegistration: null,
      })
    );

    expect(otpRepository.save).toHaveBeenCalledTimes(1);
    expect(resetToken).toBeTruthy();
  });

  it('should set reset token expiry to ten minutes', async () => {
    const beforeRequest = Date.now();

    await verifyResetOtp.execute({ email, otp });

    const afterRequest = Date.now();

    const savedChallenge = vi.mocked(otpRepository.save).mock.calls[0][0];

    const expectedMinimum = beforeRequest + 10 * 60 * 1000;
    const expectedMaximum = afterRequest + 10 * 60 * 1000;

    expect(savedChallenge.expiresAt.getTime()).toBeGreaterThanOrEqual(expectedMinimum);

    expect(savedChallenge.expiresAt.getTime()).toBeLessThanOrEqual(expectedMaximum);
  });

  it('should initialize reset token attempts to zero', async () => {
    await verifyResetOtp.execute({ email, otp });

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        attempts: 0,
      })
    );
  });

  it('should propagate challenge lookup errors', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockRejectedValue(
      new Error('Challenge lookup failed')
    );

    await expect(verifyResetOtp.execute({ email, otp })).rejects.toThrow('Challenge lookup failed');
  });

  it('should propagate challenge storage errors', async () => {
    vi.mocked(otpRepository.save).mockRejectedValue(new Error('Challenge storage failed'));

    await expect(verifyResetOtp.execute({ email, otp })).rejects.toThrow(
      'Challenge storage failed'
    );
  });
});
