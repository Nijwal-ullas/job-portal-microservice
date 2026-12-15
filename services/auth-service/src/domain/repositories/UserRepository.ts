import { User } from '../entities/User.js';
import type { UserRole, UserAccountStatus } from '../entities/User.js';

export interface UserRepository {
  save(user: User): Promise<User>;

  findByEmail(email: string): Promise<User | null>;

  findById(id: string): Promise<User | null>;

  findAllByRole(role: UserRole): Promise<User[]>;

  updateAccountStatus(
    id: string,
    accountStatus: UserAccountStatus,
    suspensionReason?: string
  ): Promise<User | null>;

  updatePassword(email: string, hashedPassword: string): Promise<boolean>;
}
