import { User, type UserRole } from '../../domain/entities/User.js';
import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import type { PasswordHasher } from '../interfaces/PasswordHasher.js';

interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export class RegisterUser {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher
  ) {}

  async execute(input: RegisterUserInput): Promise<User> {
    const existingUser = await this.userRepository.findByEmail(input.email);

    if (existingUser) {
      throw new Error('Email already registered');
    }

    const hashedPassword = await this.passwordHasher.hash(input.password);

    const user = User.create({
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email,
      password: hashedPassword,
      role: input.role,
    });

    return this.userRepository.save(user);
  }
}
