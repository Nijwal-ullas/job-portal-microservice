import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetActiveAdmins } from '../../../src/application/use-cases/GetActiveAdmins.js';
import type { User } from '../../../src/domain/entities/User.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';

describe('GetActiveAdmins', () => {
  let userRepository: {
    findAllByRole: ReturnType<typeof vi.fn>;
  };

  let getActiveAdmins: GetActiveAdmins;

  beforeEach(() => {
    userRepository = {
      findAllByRole: vi.fn(),
    };

    getActiveAdmins = new GetActiveAdmins(userRepository as unknown as UserRepository);
  });

  it('should return only active admins', async () => {
    const admins = [
      { id: 'admin-1', role: 'ADMIN', accountStatus: 'ACTIVE' },
      { id: 'admin-2', role: 'ADMIN', accountStatus: 'SUSPENDED' },
      { id: 'admin-3', role: 'ADMIN', accountStatus: 'ACTIVE' },
    ] as unknown as User[];

    userRepository.findAllByRole.mockResolvedValue(admins);

    const result = await getActiveAdmins.execute();

    expect(result).toHaveLength(2);
    expect(result.map((admin) => admin.id)).toEqual(['admin-1', 'admin-3']);
  });

  it('should request users with ADMIN role only', async () => {
    userRepository.findAllByRole.mockResolvedValue([]);

    await getActiveAdmins.execute();

    expect(userRepository.findAllByRole).toHaveBeenCalledWith('ADMIN');
    expect(userRepository.findAllByRole).toHaveBeenCalledTimes(1);
  });

  it('should return an empty array when no active admins exist', async () => {
    userRepository.findAllByRole.mockResolvedValue([
      { id: 'admin-1', role: 'ADMIN', accountStatus: 'SUSPENDED' },
    ]);

    const result = await getActiveAdmins.execute();

    expect(result).toEqual([]);
  });

  it('should propagate repository errors', async () => {
    userRepository.findAllByRole.mockRejectedValue(new Error('Database connection failed'));

    await expect(getActiveAdmins.execute()).rejects.toThrow('Database connection failed');
  });
});
