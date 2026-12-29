import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

import { ResendRegistrationOtp } from '../../../src/application/use-cases/ResendRegistrationOtp.js';
import type { MongoOtpChallengeRepository } from '../../../src/infrastructure/repositories/MongoOtpChallengeRepository.js';
import type { OtpService } from '../../../src/infrastructure/security/OtpService.js';
import type { EmailService } from '../../../src/infrastructure/email/EmailService.js';

describe('ResendRegistrationOtp', () => {
  let otpRepository: MongoOtpChallengeRepository;
  let otpService: OtpService;
  let emailService: EmailService;
  let resendRegistrationOtp: ResendRegistrationOtp;

  const pendingRegistration = {
    name: 'John Doe',
    password: 'hashed-password',
    role: 'WORKER' as const,
  };

  const validChallenge = {
    email: 'john@example.com',
    purpose: 'REGISTRATION',
    otpHash: 'old-hash',
    expiresAt: new Date('2026-01-01T10:05:00.000Z'),
    attempts: 2,
    lastSentAt: new Date('2026-01-01T09:58:00.000Z'),
    pendingRegistration,
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));

    otpRepository = {
      findByEmailAndPurpose: vi.fn().mockResolvedValue(validChallenge),
      save: vi.fn().mockResolvedValue({}),
    } as unknown as MongoOtpChallengeRepository;

    otpService = {
      generate: vi.fn().mockReturnValue('654321'),
      hash: vi.fn().mockReturnValue('new-hashed-otp'),
    } as unknown as OtpService;

    emailService = {
      sendOtpEmail: vi.fn().mockResolvedValue(undefined),
    } as unknown as EmailService;

    resendRegistrationOtp = new ResendRegistrationOtp(otpRepository, otpService, emailService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('should successfully resend registration OTP', async () => {
    await resendRegistrationOtp.execute('john@example.com');

    expect(otpService.generate).toHaveBeenCalledOnce();
    expect(otpRepository.save).toHaveBeenCalledOnce();

    expect(emailService.sendOtpEmail).toHaveBeenCalledWith(
      'john@example.com',
      '654321',
      'REGISTRATION'
    );
  });

  it('should normalize email before searching and sending', async () => {
    await resendRegistrationOtp.execute('  JOHN@EXAMPLE.COM  ');

    expect(otpRepository.findByEmailAndPurpose).toHaveBeenCalledWith(
      'john@example.com',
      'REGISTRATION'
    );

    expect(emailService.sendOtpEmail).toHaveBeenCalledWith(
      'john@example.com',
      '654321',
      'REGISTRATION'
    );
  });

  it('should reject when registration session does not exist', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue(null);

    await expect(resendRegistrationOtp.execute('john@example.com')).rejects.toThrow(
      'Registration session not found. Please register again.'
    );

    expect(otpRepository.save).not.toHaveBeenCalled();
    expect(emailService.sendOtpEmail).not.toHaveBeenCalled();
  });

  it('should reject when pending registration details are missing', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...validChallenge,
      pendingRegistration: null,
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await expect(resendRegistrationOtp.execute('john@example.com')).rejects.toThrow(
      'Registration session not found. Please register again.'
    );

    expect(otpRepository.save).not.toHaveBeenCalled();
  });

  it('should reject resend within 60 seconds', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...validChallenge,
      lastSentAt: new Date(Date.now() - 30_000),
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await expect(resendRegistrationOtp.execute('john@example.com')).rejects.toThrow(
      'Please wait 60 seconds before requesting another OTP.'
    );

    expect(otpService.generate).not.toHaveBeenCalled();
    expect(otpRepository.save).not.toHaveBeenCalled();
  });

  it('should allow resend after exactly 60 seconds', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...validChallenge,
      lastSentAt: new Date(Date.now() - 60_000),
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await resendRegistrationOtp.execute('john@example.com');

    expect(otpRepository.save).toHaveBeenCalledOnce();
    expect(emailService.sendOtpEmail).toHaveBeenCalledOnce();
  });

  it('should allow resend after more than 60 seconds', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...validChallenge,
      lastSentAt: new Date(Date.now() - 61_000),
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await resendRegistrationOtp.execute('john@example.com');

    expect(otpRepository.save).toHaveBeenCalledOnce();
  });

  it('should store the new hashed OTP', async () => {
    await resendRegistrationOtp.execute('john@example.com');

    expect(otpService.hash).toHaveBeenCalledWith('654321');

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        otpHash: 'new-hashed-otp',
      })
    );
  });

  it('should set a new OTP expiry of 5 minutes', async () => {
    await resendRegistrationOtp.execute('john@example.com');

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      })
    );
  });

  it('should preserve pending registration details and reset attempts', async () => {
    await resendRegistrationOtp.execute('john@example.com');

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        attempts: 0,
        pendingRegistration,
      })
    );
  });

  it('should reject when OTP storage fails', async () => {
    vi.mocked(otpRepository.save).mockRejectedValue(new Error('OTP storage failed'));

    await expect(resendRegistrationOtp.execute('john@example.com')).rejects.toThrow(
      'OTP storage failed'
    );

    expect(emailService.sendOtpEmail).not.toHaveBeenCalled();
  });

  it('should reject when email delivery fails', async () => {
    vi.mocked(emailService.sendOtpEmail).mockRejectedValue(new Error('Email delivery failed'));

    await expect(resendRegistrationOtp.execute('john@example.com')).rejects.toThrow(
      'Email delivery failed'
    );
  });
});
