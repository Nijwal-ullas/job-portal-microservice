import type { User, UserAccountStatus } from '../../domain/entities/User.js';
import type { UserRepository } from '../../domain/repositories/UserRepository.js';

export class UpdateWorkerAccountStatus {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(workerId: string, status: UserAccountStatus, reason?: string): Promise<User> {
    if (!workerId.trim()) {
      throw new Error('Worker ID is required');
    }

    if (status !== 'ACTIVE' && status !== 'SUSPENDED') {
      throw new Error('Invalid account status');
    }

    if (status === 'SUSPENDED' && !reason?.trim()) {
      throw new Error('Suspension reason is required');
    }

    const worker = await this.userRepository.updateAccountStatus(workerId, status, reason);

    if (!worker) {
      throw new Error('Worker not found');
    }

    return worker;
  }
}
