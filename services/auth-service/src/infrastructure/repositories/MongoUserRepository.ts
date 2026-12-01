import { User } from '../../domain/entities/User.js';
import type { UserRepository } from '../../domain/repositories/UserRepository.js';
import { UserModel } from '../database/UserModel.js';

export class MongoUserRepository implements UserRepository {
  async save(user: User): Promise<User> {
    const savedUser = await UserModel.create({
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
    });

    return User.create({
      id: savedUser.id,
      name: savedUser.name,
      email: savedUser.email,
      password: savedUser.password,
      role: savedUser.role,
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
    });
  }
}
