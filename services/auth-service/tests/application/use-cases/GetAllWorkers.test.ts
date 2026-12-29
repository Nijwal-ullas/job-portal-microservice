import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetAllWorkers } from '../../../src/application/use-cases/GetAllWorkers.js';
import type { User } from '../../../src/domain/entities/User.js';
import type { UserRepository } from '../../../src/domain/repositories/UserRepository.js';

describe('GetAllWorkers', () => {
  let userRepository: {
    findAllByRole: ReturnType<typeof vi.fn>;
  };

  let getAllWorkers: GetAllWorkers;

  beforeEach(() => {
    userRepository = {
      findAllByRole: vi.fn(),
    };

    getAllWorkers = new GetAllWorkers(userRepository as unknown as UserRepository);
  });

  it('should successfully return all workers', async () => {
    const workers = [
      { id: 'worker-1', role: 'WORKER' },
      { id: 'worker-2', role: 'WORKER' },
    ] as unknown as User[];

    userRepository.findAllByRole.mockResolvedValue(workers);

    const result = await getAllWorkers.execute();

    expect(result).toEqual(workers);
    expect(result).toHaveLength(2);
  });

  it('should request users with WORKER role only', async () => {
    userRepository.findAllByRole.mockResolvedValue([]);

    await getAllWorkers.execute();

    expect(userRepository.findAllByRole).toHaveBeenCalledWith('WORKER');
    expect(userRepository.findAllByRole).toHaveBeenCalledTimes(1);
  });

  it('should return an empty array when no workers exist', async () => {
    userRepository.findAllByRole.mockResolvedValue([]);

    const result = await getAllWorkers.execute();

    expect(result).toEqual([]);
    expect(result).toHaveLength(0);
  });

  it('should propagate repository errors', async () => {
    const error = new Error('Database connection failed');

    userRepository.findAllByRole.mockRejectedValue(error);

    await expect(getAllWorkers.execute()).rejects.toThrow('Database connection failed');
  });
});
