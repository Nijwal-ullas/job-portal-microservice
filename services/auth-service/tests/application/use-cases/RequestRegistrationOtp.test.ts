import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

import { RequestRegistrationOtp } from '../../../src/application/use-cases/RequestRegistrationOtp.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';
import type { PasswordHasher } from '../../../src/application/interfaces/PasswordHasher.js';
import type { MongoOtpChallengeRepository } from '../../../src/infrastructure/repositories/MongoOtpChallengeRepository.js';
import type { OtpService } from '../../../src/infrastructure/security/OtpService.js';
import type { EmailService } from '../../../src/infrastructure/email/EmailService.js';

describe('RequestRegistrationOtp', () => {
  let userRepository: UserRepository;
  let passwordHasher: PasswordHasher;
  let otpRepository: MongoOtpChallengeRepository;
  let otpService: OtpService;
  let emailService: EmailService;
  let requestRegistrationOtp: RequestRegistrationOtp;

  const validInput = {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'Password123!',
    role: 'WORKER' as const,
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));

    userRepository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      save: vi.fn(),
      findById: vi.fn(),
      findAllByRole: vi.fn(),
      updateAccountStatus: vi.fn(),
      updatePassword: vi.fn(),
    };

    passwordHasher = {
      hash: vi.fn().mockResolvedValue('hashed-password'),
      compare: vi.fn(),
    };

    otpRepository = {
      findByEmailAndPurpose: vi.fn().mockResolvedValue(null),
      save: vi.fn().mockResolvedValue({}),
      deleteByEmailAndPurpose: vi.fn().mockResolvedValue(undefined),
    } as unknown as MongoOtpChallengeRepository;

    otpService = {
      generate: vi.fn().mockReturnValue('123456'),
      hash: vi.fn().mockReturnValue('hashed-otp'),
    } as unknown as OtpService;

    emailService = {
      sendOtpEmail: vi.fn().mockResolvedValue(undefined),
    } as unknown as EmailService;

    requestRegistrationOtp = new RequestRegistrationOtp(
      userRepository,
      passwordHasher,
      otpRepository,
      otpService,
      emailService
    );

    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('should successfully request registration OTP for a worker', async () => {
    await requestRegistrationOtp.execute(validInput);

    expect(otpRepository.save).toHaveBeenCalledOnce();
    expect(emailService.sendOtpEmail).toHaveBeenCalledWith(
      'john@example.com',
      '123456',
      'REGISTRATION'
    );
  });

  it('should successfully request registration OTP for a recruiter', async () => {
    await requestRegistrationOtp.execute({
      ...validInput,
      role: 'RECRUITER',
    });

    expect(otpRepository.save).toHaveBeenCalledOnce();
    expect(emailService.sendOtpEmail).toHaveBeenCalledOnce();
  });

  it('should normalize name and email before processing', async () => {
    await requestRegistrationOtp.execute({
      ...validInput,
      name: '  John Doe  ',
      email: '  JOHN@EXAMPLE.COM  ',
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith('john@example.com');

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'john@example.com',
        pendingRegistration: expect.objectContaining({
          name: 'John Doe',
          role: 'WORKER',
        }),
      })
    );
  });

  it.each([
    ['', 'john@example.com', 'Password123!'],
    ['John Doe', '', 'Password123!'],
    ['John Doe', 'john@example.com', ''],
  ])('should reject missing required fields', async (name, email, password) => {
    await expect(
      requestRegistrationOtp.execute({
        name,
        email,
        password,
        role: 'WORKER',
      })
    ).rejects.toThrow('Name, email and password are required');

    expect(userRepository.findByEmail).not.toHaveBeenCalled();
  });

  it('should reject ADMIN registration role', async () => {
    await expect(
      requestRegistrationOtp.execute({
        ...validInput,
        role: 'ADMIN' as 'WORKER',
      })
    ).rejects.toThrow('Invalid registration role');

    expect(userRepository.findByEmail).not.toHaveBeenCalled();
  });

  it('should reject passwords shorter than 8 characters', async () => {
    await expect(
      requestRegistrationOtp.execute({
        ...validInput,
        password: '1234567',
      })
    ).rejects.toThrow('Password must contain at least 8 characters');

    expect(userRepository.findByEmail).not.toHaveBeenCalled();
  });

  it('should reject registration when email already exists', async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(
      {} as Awaited<ReturnType<UserRepository['findByEmail']>>
    );

    await expect(requestRegistrationOtp.execute(validInput)).rejects.toThrow(
      'Email already registered'
    );

    expect(otpRepository.save).not.toHaveBeenCalled();
    expect(emailService.sendOtpEmail).not.toHaveBeenCalled();
  });

  it('should reject another OTP request within 60 seconds', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      lastSentAt: new Date(Date.now() - 30_000),
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await expect(requestRegistrationOtp.execute(validInput)).rejects.toThrow(
      'Please wait 60 seconds before requesting another OTP'
    );

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(otpRepository.save).not.toHaveBeenCalled();
  });

  it('should allow another OTP request after 60 seconds', async () => {
    vi.mocked(otpRepository.findByEmailAndPurpose).mockResolvedValue({
      lastSentAt: new Date(Date.now() - 61_000),
    } as Awaited<ReturnType<MongoOtpChallengeRepository['findByEmailAndPurpose']>>);

    await requestRegistrationOtp.execute(validInput);

    expect(otpRepository.save).toHaveBeenCalledOnce();
    expect(emailService.sendOtpEmail).toHaveBeenCalledOnce();
  });

  it('should hash the password before storing the registration', async () => {
    await requestRegistrationOtp.execute(validInput);

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        pendingRegistration: expect.objectContaining({
          password: 'hashed-password',
        }),
      })
    );
  });

  it('should store the hashed OTP instead of the original OTP', async () => {
    await requestRegistrationOtp.execute(validInput);

    expect(otpService.hash).toHaveBeenCalledWith('123456');

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        otpHash: 'hashed-otp',
      })
    );
  });

  it('should set OTP expiry to 5 minutes', async () => {
    await requestRegistrationOtp.execute(validInput);

    expect(otpRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      })
    );
  });

  it('should reject when password hashing fails', async () => {
    vi.mocked(passwordHasher.hash).mockRejectedValue(new Error('Password hashing failed'));

    await expect(requestRegistrationOtp.execute(validInput)).rejects.toThrow(
      'Password hashing failed'
    );

    expect(otpRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when OTP generation fails', async () => {
    vi.mocked(otpService.generate).mockImplementation(() => {
      throw new Error('OTP generation failed');
    });

    await expect(requestRegistrationOtp.execute(validInput)).rejects.toThrow(
      'OTP generation failed'
    );

    expect(otpRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when OTP storage fails', async () => {
    vi.mocked(otpRepository.save).mockRejectedValue(new Error('OTP storage failed'));

    await expect(requestRegistrationOtp.execute(validInput)).rejects.toThrow('OTP storage failed');

    expect(emailService.sendOtpEmail).not.toHaveBeenCalled();
  });

  it('should delete OTP challenge when email delivery fails', async () => {
    vi.mocked(emailService.sendOtpEmail).mockRejectedValue(new Error('Email delivery failed'));

    await expect(requestRegistrationOtp.execute(validInput)).resolves.toBeUndefined();

    expect(otpRepository.deleteByEmailAndPurpose).toHaveBeenCalledWith(
      'john@example.com',
      'REGISTRATION'
    );
  });

  it('should reject if OTP cleanup fails after email delivery failure', async () => {
    vi.mocked(emailService.sendOtpEmail).mockRejectedValue(new Error('Email delivery failed'));

    vi.mocked(otpRepository.deleteByEmailAndPurpose).mockRejectedValue(
      new Error('OTP cleanup failed')
    );

    await expect(requestRegistrationOtp.execute(validInput)).rejects.toThrow('OTP cleanup failed');
  });
});
