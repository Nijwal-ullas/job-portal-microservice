import { WorkerProfile } from '../entities/WorkerProfile.js';

export interface WorkerProfileRepository {
  save(profile: WorkerProfile): Promise<WorkerProfile>;

  findByUserId(userId: string): Promise<WorkerProfile | null>;

  findById(id: string): Promise<WorkerProfile | null>;

  findAll(): Promise<WorkerProfile[]>;

  update(profile: WorkerProfile): Promise<WorkerProfile>;
}
