import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DeleteJob } from '../src/application/use-cases/DeleteJob.js';
import { Job } from '../src/domain/entities/Job.js';
import type { JobRepository } from '../src/domain/repositories/JobRepository.js';

describe('DeleteJob', () => {
  let jobRepository: JobRepository;
  let deleteJob: DeleteJob;

  const validInput = {
    jobId: 'job-123',
    recruiterId: 'recruiter-123',
  };

  const existingJob = Job.create({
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
    isArchived: false,
  });

  beforeEach(() => {
    jobRepository = {
      findById: vi.fn().mockResolvedValue(existingJob),
      delete: vi.fn().mockResolvedValue(undefined),
    } as unknown as JobRepository;

    deleteJob = new DeleteJob(jobRepository);
  });

  it('should successfully delete a job', async () => {
    await expect(deleteJob.execute(validInput)).resolves.toBeUndefined();

    expect(jobRepository.findById).toHaveBeenCalledWith('job-123');
    expect(jobRepository.delete).toHaveBeenCalledWith('job-123');
    expect(jobRepository.delete).toHaveBeenCalledOnce();
  });

  it('should reject when the job does not exist', async () => {
    vi.mocked(jobRepository.findById).mockResolvedValue(null);

    await expect(deleteJob.execute(validInput)).rejects.toThrow('Job not found');

    expect(jobRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject when another recruiter tries to delete the job', async () => {
    await expect(
      deleteJob.execute({
        ...validInput,
        recruiterId: 'different-recruiter',
      })
    ).rejects.toThrow('You are not allowed to delete this job');

    expect(jobRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject deleting an archived job', async () => {
    const archivedJob = Job.create({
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
      isArchived: true,
    });

    vi.mocked(jobRepository.findById).mockResolvedValue(archivedJob);

    await expect(deleteJob.execute(validInput)).rejects.toThrow(
      'This job is archived. Only Admin can manage its archive status'
    );

    expect(jobRepository.delete).not.toHaveBeenCalled();
  });

  it('should reject deleting a closed job', async () => {
    const closedJob = Job.create({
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
      status: 'CLOSED',
      isArchived: false,
    });

    vi.mocked(jobRepository.findById).mockResolvedValue(closedJob);

    await expect(deleteJob.execute(validInput)).rejects.toThrow('A closed job cannot be deleted');

    expect(jobRepository.delete).not.toHaveBeenCalled();
  });

  it('should propagate repository delete errors', async () => {
    vi.mocked(jobRepository.delete).mockRejectedValue(new Error('Database delete failed'));

    await expect(deleteJob.execute(validInput)).rejects.toThrow('Database delete failed');
  });
});
