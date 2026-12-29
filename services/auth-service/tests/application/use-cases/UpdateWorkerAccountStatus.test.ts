import { describe, it, expect, vi, beforeEach } from 'vitest';

import { UpdateWorkerAccountStatus } from '../../../src/application/use-cases/UpdateWorkerAccountStatus.js';
import type { User, UserAccountStatus } from '../../../src/domain/entities/User.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';

describe('UpdateWorkerAccountStatus', () => {
  let userRepository: {
    updateAccountStatus: ReturnType<typeof vi.fn>;
  };

  let updateWorkerAccountStatus: UpdateWorkerAccountStatus;

  beforeEach(() => {
    userRepository = {
      updateAccountStatus: vi.fn(),
    };

    updateWorkerAccountStatus = new UpdateWorkerAccountStatus(
      userRepository as unknown as UserRepository
    );
  });

  it('should successfully activate a worker', async () => {
    const worker = {
      id: 'worker-1',
      role: 'WORKER',
      accountStatus: 'ACTIVE',
    } as unknown as User;

    userRepository.updateAccountStatus.mockResolvedValue(worker);

    const result = await updateWorkerAccountStatus.execute('worker-1', 'ACTIVE');

    expect(result).toEqual(worker);
    expect(userRepository.updateAccountStatus).toHaveBeenCalledWith(
      'worker-1',
      'ACTIVE',
      undefined
    );
  });

  it('should successfully suspend a worker with a reason', async () => {
    const worker = {
      id: 'worker-1',
      role: 'WORKER',
      accountStatus: 'SUSPENDED',
    } as unknown as User;

    userRepository.updateAccountStatus.mockResolvedValue(worker);

    const result = await updateWorkerAccountStatus.execute(
      'worker-1',
      'SUSPENDED',
      'Policy violation'
    );

    expect(result).toEqual(worker);
    expect(userRepository.updateAccountStatus).toHaveBeenCalledWith(
      'worker-1',
      'SUSPENDED',
      'Policy violation'
    );
  });

  it('should reject an empty worker ID', async () => {
    await expect(updateWorkerAccountStatus.execute('', 'ACTIVE')).rejects.toThrow(
      'Worker ID is required'
    );

    expect(userRepository.updateAccountStatus).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only worker ID', async () => {
    await expect(updateWorkerAccountStatus.execute('   ', 'ACTIVE')).rejects.toThrow(
      'Worker ID is required'
    );

    expect(userRepository.updateAccountStatus).not.toHaveBeenCalled();
  });

  it('should reject an invalid account status', async () => {
    await expect(
      updateWorkerAccountStatus.execute('worker-1', 'PENDING' as UserAccountStatus)
    ).rejects.toThrow('Invalid account status');

    expect(userRepository.updateAccountStatus).not.toHaveBeenCalled();
  });

  it('should reject suspension without a reason', async () => {
    await expect(updateWorkerAccountStatus.execute('worker-1', 'SUSPENDED')).rejects.toThrow(
      'Suspension reason is required'
    );

    expect(userRepository.updateAccountStatus).not.toHaveBeenCalled();
  });

  it('should reject suspension with a whitespace-only reason', async () => {
    await expect(updateWorkerAccountStatus.execute('worker-1', 'SUSPENDED', '   ')).rejects.toThrow(
      'Suspension reason is required'
    );

    expect(userRepository.updateAccountStatus).not.toHaveBeenCalled();
  });

  it('should reject when the worker is not found', async () => {
    userRepository.updateAccountStatus.mockResolvedValue(null);

    await expect(updateWorkerAccountStatus.execute('worker-1', 'ACTIVE')).rejects.toThrow(
      'Worker not found'
    );
  });

  it('should propagate repository errors', async () => {
    userRepository.updateAccountStatus.mockRejectedValue(new Error('Database connection failed'));

    await expect(updateWorkerAccountStatus.execute('worker-1', 'ACTIVE')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
