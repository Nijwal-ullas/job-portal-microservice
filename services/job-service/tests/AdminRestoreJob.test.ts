import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminRestoreJob } from '../src/application/use-cases/AdminRestoreJob.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('AdminRestoreJob', () => {
  let jobRepository: JobRepository;
  let adminRestoreJob: AdminRestoreJob;

  const createJob = (isArchived = true) =>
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
      archivedAt: isArchived ? new Date('2026-01-01') : undefined,
      archivedBy: isArchived ? 'admin-123' : undefined,
      archiveReason: isArchived ? 'Policy violation' : undefined,
    });

  beforeEach(() => {
    jobRepository = {
      findById: vi.fn().mockResolvedValue(createJob()),
      update: vi.fn(async (job: Job) => job),
    } as unknown as JobRepository;

    adminRestoreJob = new AdminRestoreJob(jobRepository);
  });

  it('should successfully restore an archived job', async () => {
    const result = await adminRestoreJob.execute({
      jobId: 'job-123',
    });

    expect(result.isArchived).toBe(false);
    expect(jobRepository.update).toHaveBeenCalledOnce();
  });

  it('should clear archive date when restoring a job', async () => {
    const result = await adminRestoreJob.execute({
      jobId: 'job-123',
    });

    expect(result.archivedAt).toBeUndefined();
  });

  it('should clear archived admin ID when restoring a job', async () => {
    const result = await adminRestoreJob.execute({
      jobId: 'job-123',
    });

    expect(result.archivedBy).toBeUndefined();
  });

  it('should clear archive reason when restoring a job', async () => {
    const result = await adminRestoreJob.execute({
      jobId: 'job-123',
    });

    expect(result.archiveReason).toBeUndefined();
  });

  it('should preserve the original job status when restoring', async () => {
    const result = await adminRestoreJob.execute({
      jobId: 'job-123',
    });

    expect(result.status).toBe('PUBLISHED');
  });

  it('should reject when the job does not exist', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(null);

    await expect(adminRestoreJob.execute({ jobId: 'job-123' })).rejects.toThrow('Job not found');

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should reject restoring a job that is not archived', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(createJob(false));

    await expect(adminRestoreJob.execute({ jobId: 'job-123' })).rejects.toThrow(
      'This job is not archived'
    );

    expect(jobRepository.update).not.toHaveBeenCalled();
  });

  it('should propagate repository update errors', async () => {
    vi.mocked(jobRepository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(adminRestoreJob.execute({ jobId: 'job-123' })).rejects.toThrow(
      'Database update failed'
    );
  });
});
