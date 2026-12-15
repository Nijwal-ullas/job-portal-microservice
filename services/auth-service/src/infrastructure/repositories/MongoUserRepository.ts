import { User } from '../../domain/entities/User.js';
import type { UserRole, UserAccountStatus } from '../../domain/entities/User.js';
import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import { UserModel } from '../database/UserModel.js';

export class MongoUserRepository implements UserRepository {
  async save(user: User): Promise<User> {
    const savedUser = await UserModel.create({
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
      accountStatus: user.accountStatus,
      suspensionReason: user.suspensionReason ?? undefined,
    });

    return User.create({
      id: savedUser.id,
      name: savedUser.name,
      email: savedUser.email,
      password: savedUser.password,
      role: savedUser.role,
      accountStatus: savedUser.accountStatus,
      suspensionReason: savedUser.suspensionReason,
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await UserModel.findOne({
      email: email.toLowerCase(),
    });

    if (!user) {
      return null;
    }

    return User.create({
      id: user.id,
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
      accountStatus: user.accountStatus ?? 'ACTIVE',
      suspensionReason: user.suspensionReason ?? null,
    });
  }

  async findById(id: string): Promise<User | null> {
    const user = await UserModel.findById(id);

    if (!user) {
      return null;
    }

    return User.create({
      id: user.id,
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
      accountStatus: user.accountStatus ?? 'ACTIVE',
      suspensionReason: user.suspensionReason ?? null,
    });
  }

  async findAllByRole(role: UserRole): Promise<User[]> {
    const users = await UserModel.find({ role }).sort({ createdAt: -1 });

    return users.map((user) =>
      User.create({
        id: user.id,
        name: user.name,
        email: user.email,
        password: user.password,
        role: user.role,
        accountStatus: user.accountStatus ?? 'ACTIVE',
        suspensionReason: user.suspensionReason ?? null,
      })
    );
  }

  async updateAccountStatus(
    id: string,
    accountStatus: UserAccountStatus,
    suspensionReason?: string
  ): Promise<User | null> {
    const user = await UserModel.findOneAndUpdate(
      { _id: id, role: 'WORKER' },
      {
        $set: {
          accountStatus,
          suspensionReason: accountStatus === 'SUSPENDED' ? suspensionReason?.trim() : null,
        },
      },
      { new: true, runValidators: true }
    );

    if (!user) {
      return null;
    }

    return User.create({
      id: user.id,
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
      accountStatus: user.accountStatus,
      suspensionReason: user.suspensionReason ?? null,
    });
  }

  async updatePassword(email: string, hashedPassword: string): Promise<boolean> {
    const result = await UserModel.updateOne(
      { email: email.trim().toLowerCase() },
      { $set: { password: hashedPassword } }
    );

    return result.modifiedCount === 1;
  }
}
