import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GetRecruiterJobs } from '../src/application/use-cases/GetRecruiterJobs.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('GetRecruiterJobs', () => {
  let jobRepository: JobRepository;
  let getRecruiterJobs: GetRecruiterJobs;

  const createJob = (
    id: string,
    status: 'DRAFT' | 'PUBLISHED' | 'CLOSED' = 'PUBLISHED',
    isArchived = false
  ) =>
    Job.create({
      id,
      recruiterId: 'recruiter-123',
      title: 'Full Stack Developer',
      description: 'Looking for a skilled developer.',
      location: 'Kochi',
      employmentType: 'FULL_TIME',
      workMode: 'HYBRID',
      experienceMin: 1,
      experienceMax: 5,
      skills: ['React', 'Node.js'],
      openings: 2,
      status,
      isArchived,
    });

  beforeEach(() => {
    jobRepository = {
      findByRecruiterId: vi.fn().mockResolvedValue([createJob('job-123'), createJob('job-456')]),
    } as unknown as JobRepository;

    getRecruiterJobs = new GetRecruiterJobs(jobRepository);
  });

  it('should return all jobs belonging to the recruiter', async () => {
    const result = await getRecruiterJobs.execute('recruiter-123');

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('job-123');
    expect(result[1].id).toBe('job-456');
  });

  it('should call findByRecruiterId with the correct recruiter ID', async () => {
    await getRecruiterJobs.execute('recruiter-123');

    expect(jobRepository.findByRecruiterId).toHaveBeenCalledWith('recruiter-123');
    expect(jobRepository.findByRecruiterId).toHaveBeenCalledOnce();
  });

  it('should return an empty array when the recruiter has no jobs', async () => {
    vi.mocked(jobRepository.findByRecruiterId).mockResolvedValue([]);

    const result = await getRecruiterJobs.execute('recruiter-123');

    expect(result).toEqual([]);
  });

  it('should include closed jobs', async () => {
    vi.mocked(jobRepository.findByRecruiterId).mockResolvedValue([createJob('job-123', 'CLOSED')]);

    const result = await getRecruiterJobs.execute('recruiter-123');

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('CLOSED');
  });

  it('should include archived jobs', async () => {
    vi.mocked(jobRepository.findByRecruiterId).mockResolvedValue([
      createJob('job-123', 'PUBLISHED', true),
    ]);

    const result = await getRecruiterJobs.execute('recruiter-123');

    expect(result).toHaveLength(1);
    expect(result[0].isArchived).toBe(true);
  });

  it('should propagate repository errors', async () => {
    vi.mocked(jobRepository.findByRecruiterId).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(getRecruiterJobs.execute('recruiter-123')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
