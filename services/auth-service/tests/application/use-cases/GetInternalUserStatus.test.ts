import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetInternalUserStatus } from '../../../src/application/use-cases/GetInternalUserStatus.js';
import type { User } from '../../../src/domain/entities/User.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';

describe('GetInternalUserStatus', () => {
  let userRepository: {
    findById: ReturnType<typeof vi.fn>;
  };

  let getInternalUserStatus: GetInternalUserStatus;

  beforeEach(() => {
    userRepository = {
      findById: vi.fn(),
    };

    getInternalUserStatus = new GetInternalUserStatus(userRepository as unknown as UserRepository);
  });

  it('should return the user when found', async () => {
    const user = { id: 'user-1', accountStatus: 'ACTIVE' } as User;

    userRepository.findById.mockResolvedValue(user);

    const result = await getInternalUserStatus.execute('user-1');

    expect(result).toEqual(user);
    expect(userRepository.findById).toHaveBeenCalledWith('user-1');
  });

  it('should return null when the user does not exist', async () => {
    userRepository.findById.mockResolvedValue(null);

    const result = await getInternalUserStatus.execute('unknown-user');

    expect(result).toBeNull();
  });

  it('should propagate repository errors', async () => {
    userRepository.findById.mockRejectedValue(new Error('Database connection failed'));

    await expect(getInternalUserStatus.execute('user-1')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
