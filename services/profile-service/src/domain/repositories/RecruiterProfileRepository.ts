import { RecruiterProfile } from '../entities/RecruiterProfile.js';

export interface RecruiterProfileRepository {
  save(profile: RecruiterProfile): Promise<RecruiterProfile>;

  findByUserId(userId: string): Promise<RecruiterProfile | null>;

  findById(id: string): Promise<RecruiterProfile | null>;

  update(profile: RecruiterProfile): Promise<RecruiterProfile>;
}
