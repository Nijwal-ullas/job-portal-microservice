import type { User } from '../../domain/entities/User.js';
import type { UserRepository } from '../../domain/repositories/UserRepository.js';

export class GetActiveAdmins {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(): Promise<User[]> {
    const admins = await this.userRepository.findAllByRole('ADMIN');

    return admins.filter((admin) => admin.accountStatus === 'ACTIVE');
  }
}
