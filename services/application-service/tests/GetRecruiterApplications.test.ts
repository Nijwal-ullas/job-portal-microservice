import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';
import { GetRecruiterApplications } from '../src/application/use-cases/GetRecruiterApplications.js';

describe('GetRecruiterApplications', () => {
  let applicationRepository: ApplicationRepository;
  let getRecruiterApplications: GetRecruiterApplications;

  const application1 = Application.create({
    id: 'application-1',
    jobId: 'job-1',
    workerId: 'worker-1',
    recruiterId: 'recruiter-1',
    resumeUrl: 'https://example.com/resume1.pdf',
    status: 'PENDING',
  });

  const application2 = Application.create({
    id: 'application-2',
    jobId: 'job-2',
    workerId: 'worker-2',
    recruiterId: 'recruiter-1',
    resumeUrl: 'https://example.com/resume2.pdf',
    status: 'SHORTLISTED',
  });

  beforeEach(() => {
    applicationRepository = {
      findByRecruiterId: vi.fn(),
    } as unknown as ApplicationRepository;

    getRecruiterApplications = new GetRecruiterApplications(applicationRepository);
  });

  it('should return all applications belonging to the recruiter', async () => {
    vi.mocked(applicationRepository.findByRecruiterId).mockResolvedValue([
      application1,
      application2,
    ]);

    const result = await getRecruiterApplications.execute('recruiter-1');

    expect(result).toEqual([application1, application2]);
    expect(applicationRepository.findByRecruiterId).toHaveBeenCalledWith('recruiter-1');
  });

  it('should return an empty array when the recruiter has no applications', async () => {
    vi.mocked(applicationRepository.findByRecruiterId).mockResolvedValue([]);

    const result = await getRecruiterApplications.execute('recruiter-1');

    expect(result).toEqual([]);
  });

  it('should throw an error when recruiter ID is empty', async () => {
    await expect(getRecruiterApplications.execute('')).rejects.toThrow('Recruiter ID is required');

    expect(applicationRepository.findByRecruiterId).not.toHaveBeenCalled();
  });

  it('should propagate repository errors', async () => {
    vi.mocked(applicationRepository.findByRecruiterId).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(getRecruiterApplications.execute('recruiter-1')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
