import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RegisterUser } from '../../../src/application/use-cases/RegisterUser.js';
import { User } from '../../../src/domain/entities/User.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';
import type { PasswordHasher } from '../../../src/application/interfaces/PasswordHasher.js';

describe('RegisterUser', () => {
  let userRepository: UserRepository;
  let passwordHasher: PasswordHasher;
  let registerUser: RegisterUser;

  beforeEach(() => {
    userRepository = {
      save: vi.fn(),
      findByEmail: vi.fn().mockResolvedValue(null),
      findById: vi.fn(),
      findAllByRole: vi.fn(),
      updateAccountStatus: vi.fn(),
      updatePassword: vi.fn(),
    };

    passwordHasher = {
      hash: vi.fn().mockResolvedValue('hashed-password'),
      compare: vi.fn(),
    };

    registerUser = new RegisterUser(userRepository, passwordHasher);
  });

  const validInput = {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'Password123!',
    role: 'WORKER' as const,
  };

  it.each(['WORKER', 'RECRUITER', 'ADMIN'] as const)(
    'should successfully register a user with role %s',
    async (role) => {
      vi.mocked(userRepository.save).mockImplementation(async (user) => user);

      const result = await registerUser.execute({
        ...validInput,
        role,
      });

      expect(result).toBeInstanceOf(User);
      expect(result.role).toBe(role);
      expect(result.name).toBe('John Doe');
      expect(result.email).toBe('john@example.com');
      expect(result.password).toBe('hashed-password');
      expect(result.accountStatus).toBe('ACTIVE');

      expect(userRepository.findByEmail).toHaveBeenCalledWith(validInput.email);
      expect(passwordHasher.hash).toHaveBeenCalledWith(validInput.password);
      expect(userRepository.save).toHaveBeenCalledOnce();
    }
  );

  it('should reject registration when email already exists', async () => {
    const existingUser = User.create({
      id: 'existing-user-id',
      name: 'Existing User',
      email: validInput.email,
      password: 'existing-hash',
      role: 'WORKER',
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(existingUser);

    await expect(registerUser.execute(validInput)).rejects.toThrow('Email already registered');

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('should normalize the email before saving the user', async () => {
    vi.mocked(userRepository.save).mockImplementation(async (user) => user);

    const result = await registerUser.execute({
      ...validInput,
      email: '  JOHN@EXAMPLE.COM  ',
    });

    expect(result.email).toBe('john@example.com');
  });

  it('should hash the password before saving the user', async () => {
    vi.mocked(userRepository.save).mockImplementation(async (user) => user);

    await registerUser.execute(validInput);

    expect(passwordHasher.hash).toHaveBeenCalledBefore(
      userRepository.save as ReturnType<typeof vi.fn>
    );
  });

  it('should fail when password hashing fails', async () => {
    vi.mocked(passwordHasher.hash).mockRejectedValue(new Error('Password hashing failed'));

    await expect(registerUser.execute(validInput)).rejects.toThrow('Password hashing failed');

    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('should fail when repository save fails', async () => {
    vi.mocked(userRepository.save).mockRejectedValue(new Error('Database save failed'));

    await expect(registerUser.execute(validInput)).rejects.toThrow('Database save failed');
  });

  it('should fail when email lookup fails', async () => {
    vi.mocked(userRepository.findByEmail).mockRejectedValue(new Error('Database lookup failed'));

    await expect(registerUser.execute(validInput)).rejects.toThrow('Database lookup failed');

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(userRepository.save).not.toHaveBeenCalled();
  });
});
