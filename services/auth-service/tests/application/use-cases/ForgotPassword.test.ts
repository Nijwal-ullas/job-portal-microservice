import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ForgotPassword } from '../../../src/application/use-cases/ForgotPassword.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';
import { MongoOtpChallengeRepository } from '../../../src/infrastructure/repositories/MongoOtpChallengeRepository.js';
import { OtpService } from '../../../src/infrastructure/security/OtpService.js';
import { EmailService } from '../../../src/infrastructure/email/EmailService.js';

describe('ForgotPassword', () => {
  const email = 'john@example.com';
  const otp = '123456';

  let userRepository: UserRepository;
  let otpRepository: MongoOtpChallengeRepository;
  let otpService: OtpService;
  let emailService: EmailService;
  let forgotPassword: ForgotPassword;

  beforeEach(() => {
    userRepository = {
      findByEmail: vi.fn().mockResolvedValue({
        id: 'user-123',
        name: 'John Doe',
        email,
        password: 'hashed-password',
        role: 'WORKER',
        accountStatus: 'ACTIVE',
      }),
    } as unknown as UserRepository;

    otpRepository = {
      findByEmailAndPurpose: vi.fn().mockResolvedValue(null),
      save: vi.fn().mockResolvedValue(undefined),
    } as unknown as MongoOtpChallengeRepository;

    otpService = {
      generate: vi.fn().mockReturnValue(otp),
      hash: vi.fn().mockReturnValue('hashed-otp'),
    } as unknown as OtpService;

    emailService = {
      sendOtpEmail: vi.fn().mockResolvedValue(undefined),
    } as unknown as EmailService;

    forgotPassword = new ForgotPassword(userRepository, otpRepository, otpService, emailService);
  });

  it('should successfully request a password reset OTP', async () => {
    await expect(forgotPassword.execute(email)).resolves.toBeUndefined();

    expect(otpService.generate).toHaveBeenCalled();
    expect(emailService.sendOtpEmail).toHaveBeenCalledWith(email, otp, 'PASSWORD_RESET');
  });

  it('should return without sending OTP when user does not exist', async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);

    await expect(forgotPassword.execute(email)).resolves.toBeUndefined();

    expect(otpRepository.findByEmailAndPurpose).not.toHaveBeenCalled();
    expect(otpService.generate).not.toHaveBeenCalled();
    expect(emailService.sendOtpEmail).not.toHaveBeenCalled();
  });

  it('should normalize email to lowercase', async () => {
    await forgotPassword.execute('JOHN@EXAMPLE.COM');

    expect(userRepository.findByEmail).toHaveBeenCalledWith(email);
  });

  it('should trim whitespace from email', async () => {
    await forgotPassword.execute('  john@example.com  ');

    expect(userRepository.findByEmail).toHaveBeenCalledWith(email);
  });

  it('should reject when a pending registration challenge is within 60 seconds', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      email,
      purpose: 'PASSWORD_RESET',
      otpHash: 'old-hash',
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(),
      pendingRegistration: {
        name: 'John Doe',
        password: 'hashed-password',
        role: 'WORKER',
      },
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await expect(forgotPassword.execute(email)).rejects.toThrow(
      'Please wait before requesting another OTP.'
    );

    expect(otpService.generate).not.toHaveBeenCalled();
  });

  it('should reject when an existing challenge is within 60 seconds', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      email,
      purpose: 'PASSWORD_RESET',
      otpHash: 'old-hash',
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(),
      pendingRegistration: null,
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await expect(forgotPassword.execute(email)).rejects.toThrow(
      'Please wait 60 seconds before requesting another OTP.'
    );

    expect(otpService.generate).not.toHaveBeenCalled();
  });

  it('should allow another OTP request after 60 seconds', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      email,
      purpose: 'PASSWORD_RESET',
      otpHash: 'old-hash',
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 0,
      lastSentAt: new Date(Date.now() - 61_000),
      pendingRegistration: null,
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await expect(forgotPassword.execute(email)).resolves.toBeUndefined();

    expect(otpService.generate).toHaveBeenCalled();
  });

  it('should allow an OTP request when no existing challenge exists', async () => {
    await expect(forgotPassword.execute(email)).resolves.toBeUndefined();

    expect(otpRepository.save).toHaveBeenCalled();
  });

  it('should generate a new OTP', async () => {
    await forgotPassword.execute(email);

    expect(otpService.generate).toHaveBeenCalledTimes(1);
  });

  it('should hash the generated OTP', async () => {
    await forgotPassword.execute(email);

    expect(otpService.hash).toHaveBeenCalledWith(otp);
  });

  it('should save the password reset challenge with correct details', async () => {
    await forgotPassword.execute(email);

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        email,
        purpose: 'PASSWORD_RESET',
        otpHash: 'hashed-otp',
        attempts: 0,
        pendingRegistration: null,
      })
    );
  });

  it('should set OTP expiry to five minutes', async () => {
    const beforeRequest = Date.now();

    await forgotPassword.execute(email);

    const afterRequest = Date.now();

    const savedChallenge = vi.mocked(otpRepository.save).mock.calls[0][0];

    const expectedMinimum = beforeRequest + 5 * 60 * 1000;
    const expectedMaximum = afterRequest + 5 * 60 * 1000;

    expect(savedChallenge.expiresAt.getTime()).toBeGreaterThanOrEqual(expectedMinimum);

    expect(savedChallenge.expiresAt.getTime()).toBeLessThanOrEqual(expectedMaximum);
  });

  it('should propagate user lookup errors', async () => {
    vi.mocked(userRepository.findByEmail).mockRejectedValue(new Error('User lookup failed'));

    await expect(forgotPassword.execute(email)).rejects.toThrow('User lookup failed');
  });

  it('should propagate email delivery errors', async () => {
    vi.mocked(emailService.sendOtpEmail).mockRejectedValue(new Error('Email delivery failed'));

    await expect(forgotPassword.execute(email)).rejects.toThrow('Email delivery failed');
  });
});
