import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VerifyRegistrationOtp } from '../../../src/application/use-cases/VerifyRegistrationOtp.js';
import { User } from '../../../src/domain/entities/User.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';
import type { MongoOtpChallengeRepository } from '../../../src/infrastructure/repositories/MongoOtpChallengeRepository.js';
import type { OtpService } from '../../../src/infrastructure/security/OtpService.js';

describe('VerifyRegistrationOtp', () => {
  let userRepository: UserRepository;
  let otpRepository: MongoOtpChallengeRepository;
  let otpService: OtpService;
  let verifyRegistrationOtp: VerifyRegistrationOtp;

  const pendingRegistration = {
    name: 'John Doe',
    password: 'hashed-password',
    role: 'WORKER' as const,
  };

  const validChallenge = {
    email: 'john@example.com',
    purpose: 'REGISTRATION',
    otpHash: 'hashed-otp',
    expiresAt: new Date('2026-01-01T10:05:00.000Z'),
    attempts: 0,
    lastSentAt: new Date('2026-01-01T10:00:00.000Z'),
    pendingRegistration,
  };

  const validInput = {
    email: 'john@example.com',
    otp: '123456',
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:02:00.000Z'));

    userRepository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      save: vi.fn().mockImplementation(async (user) => user),
      findById: vi.fn(),
      findAllByRole: vi.fn(),
      updateAccountStatus: vi.fn(),
      updatePassword: vi.fn(),
    };

    otpRepository = {
      findByEmailAndPurpose: vi.fn().mockResolvedValue(validChallenge),
      deleteByEmailAndPurpose: vi.fn().mockResolvedValue(undefined),
      incrementAttempts: vi.fn().mockResolvedValue(undefined),
      consume: vi.fn().mockResolvedValue(validChallenge),
    } as unknown as MongoOtpChallengeRepository;

    otpService = {
      verify: vi.fn().mockReturnValue(true),
    } as unknown as OtpService;

    verifyRegistrationOtp = new VerifyRegistrationOtp(userRepository, otpRepository, otpService);
  });

  it('should successfully register a worker with valid OTP', async () => {
    const result = await verifyRegistrationOtp.execute(validInput);

    expect(result).toBeInstanceOf(User);
    expect(result.name).toBe('John Doe');
    expect(result.email).toBe('john@example.com');
    expect(result.role).toBe('WORKER');
    expect(result.password).toBe('hashed-password');
    expect(result.accountStatus).toBe('ACTIVE');

    expect(userRepository.save).toHaveBeenCalledOnce();
  });

  it('should successfully register a recruiter with valid OTP', async () => {
    const recruiterChallenge = {
      ...validChallenge,
      pendingRegistration: {
        ...pendingRegistration,
        role: 'RECRUITER' as const,
      },
    };

    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue(
      recruiterChallenge as Awaited<
        ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>
      >
    );

    const result = await verifyRegistrationOtp.execute(validInput);

    expect(result.role).toBe('RECRUITER');
  });

  it('should normalize email before searching for OTP', async () => {
    await verifyRegistrationOtp.execute({
      ...validInput,
      email: '  JOHN@EXAMPLE.COM  ',
    });

    expect(otpRepository.findByEmailAndPurpose).toHaveBeenCalledWith(
      'john@example.com',
      'REGISTRATION'
    );
  });

  it('should reject when OTP is not found', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue(null);

    await expect(verifyRegistrationOtp.execute(validInput)).rejects.toThrow(
      'OTP not found. Please register again.'
    );

    expect(otpService.verify).not.toHaveBeenCalled();
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('should delete expired OTP and reject verification', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...validChallenge,
      expiresAt: new Date(Date.now()),
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await expect(verifyRegistrationOtp.execute(validInput)).rejects.toThrow(
      'OTP has expired. Please request a new one.'
    );

    expect(otpRepository.deleteByEmailAndPurpose).toHaveBeenCalledWith(
      'john@example.com',
      'REGISTRATION'
    );

    expect(otpService.verify).not.toHaveBeenCalled();
  });

  it('should delete OTP after reaching maximum attempts', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...validChallenge,
      attempts: 5,
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await expect(verifyRegistrationOtp.execute(validInput)).rejects.toThrow(
      'Too many incorrect attempts. Please register again.'
    );

    expect(otpRepository.deleteByEmailAndPurpose).toHaveBeenCalledOnce();
    expect(otpService.verify).not.toHaveBeenCalled();
  });

  it('should increment attempts when OTP is invalid', async () => {
    vi.mocked(otpService.verify).mockReturnValue(false);

    await expect(verifyRegistrationOtp.execute(validInput)).rejects.toThrow('Invalid OTP.');

    expect(otpRepository.incrementAttempts).toHaveBeenCalledWith(
      'john@example.com',
      'REGISTRATION'
    );

    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('should verify the submitted OTP against the stored hash', async () => {
    await verifyRegistrationOtp.execute(validInput);

    expect(otpService.verify).toHaveBeenCalledWith('123456', 'hashed-otp');
  });

  it('should reject when pending registration details are missing', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      ...validChallenge,
      pendingRegistration: null,
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await expect(verifyRegistrationOtp.execute(validInput)).rejects.toThrow(
      'Pending registration details not found.'
    );

    expect(userRepository.save).not.toHaveBeenCalled();
    expect(otpRepository.consume).not.toHaveBeenCalled();
  });

  it('should reject when email is already registered', async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(
      User.create({
        id: 'existing-id',
        name: 'Existing User',
        email: 'john@example.com',
        password: 'existing-hash',
        role: 'WORKER',
      })
    );

    await expect(verifyRegistrationOtp.execute(validInput)).rejects.toThrow(
      'Email already registered.'
    );

    expect(otpRepository.deleteByEmailAndPurpose).toHaveBeenCalledOnce();
    expect(otpRepository.consume).not.toHaveBeenCalled();
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when OTP has already been consumed', async () => {
    vi.mocked(otpRepository.consume).mockResolvedValue(null);

    await expect(verifyRegistrationOtp.execute(validInput)).rejects.toThrow(
      'OTP has already been used. Please register again.'
    );

    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('should consume OTP before creating the user', async () => {
    await verifyRegistrationOtp.execute(validInput);

    expect(otpRepository.consume).toHaveBeenCalledWith('john@example.com', 'REGISTRATION');

    expect(userRepository.save).toHaveBeenCalledOnce();
  });

  it('should preserve the already hashed pending password', async () => {
    await verifyRegistrationOtp.execute(validInput);

    expect(userRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        password: 'hashed-password',
      })
    );
  });

  it('should reject when user repository save fails', async () => {
    vi.mocked(userRepository.save).mockRejectedValue(new Error('User save failed'));

    await expect(verifyRegistrationOtp.execute(validInput)).rejects.toThrow('User save failed');

    expect(otpRepository.consume).toHaveBeenCalledOnce();
  });

  it('should propagate OTP repository lookup errors', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockRejectedValue(
      new Error('OTP lookup failed')
    );

    await expect(verifyRegistrationOtp.execute(validInput)).rejects.toThrow('OTP lookup failed');
  });
});
