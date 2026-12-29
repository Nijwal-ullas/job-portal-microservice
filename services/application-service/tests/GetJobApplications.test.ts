import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';
import { GetJobApplications } from '../src/application/use-cases/GetJobApplications.js';

describe('GetJobApplications', () => {
  let applicationRepository: ApplicationRepository;
  let getJobApplications: GetJobApplications;

  const recruiterApplication = Application.create({
    id: 'application-1',
    jobId: 'job-1',
    workerId: 'worker-1',
    recruiterId: 'recruiter-1',
    resumeUrl: 'https://example.com/resume1.pdf',
    status: 'PENDING',
  });

  const anotherRecruiterApplication = Application.create({
    id: 'application-2',
    jobId: 'job-1',
    workerId: 'worker-2',
    recruiterId: 'recruiter-2',
    resumeUrl: 'https://example.com/resume2.pdf',
    status: 'PENDING',
  });

  beforeEach(() => {
    applicationRepository = {
      findByJobId: vi.fn(),
    } as unknown as ApplicationRepository;

    getJobApplications = new GetJobApplications(applicationRepository);
  });

  it('should return applications belonging to the requested recruiter', async () => {
    vi.mocked(applicationRepository.findByJobId).mockResolvedValue([
      recruiterApplication,
      anotherRecruiterApplication,
    ]);

    const result = await getJobApplications.execute('job-1', 'recruiter-1');

    expect(result).toEqual([recruiterApplication]);
    expect(applicationRepository.findByJobId).toHaveBeenCalledWith('job-1');
  });

  it('should return an empty array when no applications belong to the recruiter', async () => {
    vi.mocked(applicationRepository.findByJobId).mockResolvedValue([anotherRecruiterApplication]);

    const result = await getJobApplications.execute('job-1', 'recruiter-1');

    expect(result).toEqual([]);
  });

  it('should throw an error when job ID is empty', async () => {
    await expect(getJobApplications.execute('', 'recruiter-1')).rejects.toThrow(
      'Job ID is required'
    );

    expect(applicationRepository.findByJobId).not.toHaveBeenCalled();
  });

  it('should throw an error when recruiter ID is empty', async () => {
    await expect(getJobApplications.execute('job-1', '')).rejects.toThrow(
      'Recruiter ID is required'
    );

    expect(applicationRepository.findByJobId).not.toHaveBeenCalled();
  });

  it('should propagate repository errors', async () => {
    vi.mocked(applicationRepository.findByJobId).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(getJobApplications.execute('job-1', 'recruiter-1')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
