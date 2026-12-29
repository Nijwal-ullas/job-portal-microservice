import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminArchiveJob } from '../src/application/use-cases/AdminArchiveJob.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('AdminArchiveJob', () => {
  let jobRepository: JobRepository;
  let adminArchiveJob: AdminArchiveJob;

  const validInput = {
    jobId: 'job-123',
    adminId: 'admin-123',
    reason: 'Job violates platform policies',
  };

  const createJob = (isArchived = false) =>
    Job.create({
      id: 'job-123',
      recruiterId: 'recruiter-123',
      title: 'Full Stack Developer',
      description: 'Looking for a skilled developer.',
      location: 'Kochi',
      employmentType: 'FULL_TIME',
      workMode: 'HYBRID',
      experienceMin: 1,
      experienceMax: 5,
      salaryMin: 300000,
      salaryMax: 800000,
      skills: ['React', 'Node.js', 'MongoDB'],
      openings: 2,
      status: 'PUBLISHED',
      isArchived,
    });

  beforeEach(() => {
    jobRepository = {
      findById: vi.fn().mockResolvedValue(createJob()),
      update: vi.fn(async (job: Job) => job),
    } as unknown as JobRepository;

    adminArchiveJob = new AdminArchiveJob(jobRepository);
  });

  it('should successfully archive a job', async () => {
    const result = await adminArchiveJob.execute(validInput);

    expect(result.isArchived).toBe(true);
    expect(result.archivedBy).toBe('admin-123');
    expect(result.archiveReason).toBe('Job violates platform policies');
    expect(result.archivedAt).toBeInstanceOf(Date);
    expect(jobRepository.update).toHaveBeenCalledOnce();
  });

  it('should preserve the existing job status when archiving', async () => {
    const result = await adminArchiveJob.execute(validInput);

    expect(result.status).toBe('PUBLISHED');
  });

  it('should reject when the job does not exist', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(null);

    await expect(adminArchiveJob.execute(validInput)).rejects.toThrow('Job not found');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject archiving an already archived job', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob(true));

    await expect(adminArchiveJob.execute(validInput)).rejects.toThrow(
      'This job is already archived'
    );

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject an empty admin ID', async () => {
    await expect(
      adminArchiveJob.execute({
        ...validInput,
        adminId: '',
      })
    ).rejects.toThrow('Admin ID is required');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject an admin ID containing only spaces', async () => {
    await expect(
      adminArchiveJob.execute({
        ...validInput,
        adminId: '   ',
      })
    ).rejects.toThrow('Admin ID is required');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should propagate repository update errors', async () => {
    vi.mocked(jobRepository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(adminArchiveJob.execute(validInput)).rejects.toThrow('Database update failed');
  });
});
