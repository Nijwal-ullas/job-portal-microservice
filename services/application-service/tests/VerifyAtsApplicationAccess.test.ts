import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VerifyAtsApplicationAccess } from '../src/application/use-cases/VerifyAtsApplicationAccess.js';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';

describe('VerifyAtsApplicationAccess', () => {
  let applicationRepository: ApplicationRepository;
  let useCase: VerifyAtsApplicationAccess;

  const application = Application.create({
    id: 'application-1',
    jobId: 'job-1',
    workerId: 'worker-1',
    recruiterId: 'recruiter-1',
    resumeUrl: 'https://example.com/resume.pdf',
    atsResumeId: 'ats-resume-1',
    status: 'PENDING',
  });

  beforeEach(() => {
    applicationRepository = {
      findById: vi.fn().mockResolvedValue(application),
    } as unknown as ApplicationRepository;

    useCase = new VerifyAtsApplicationAccess(applicationRepository);
  });

  it('should return the application when recruiter and ATS resume match', async () => {
    const result = await useCase.execute({
      applicationId: 'application-1',
      recruiterId: 'recruiter-1',
      atsResumeId: 'ats-resume-1',
    });

    expect(result).toBe(application);
    expect(applicationRepository.findById).toHaveBeenCalledWith('application-1');
  });

  it('should reject missing input', async () => {
    await expect(
      useCase.execute({
        applicationId: ' ',
        recruiterId: 'recruiter-1',
        atsResumeId: 'ats-resume-1',
      })
    ).rejects.toThrow('Application ID, recruiter ID and ATS resume ID are required');

    expect(applicationRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject when the application does not exist', async () => {
    vi.mocked(applicationRepository.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        applicationId: 'unknown-application',
        recruiterId: 'recruiter-1',
        atsResumeId: 'ats-resume-1',
      })
    ).rejects.toThrow('Application or ATS access not found');
  });

  it('should reject a different recruiter', async () => {
    await expect(
      useCase.execute({
        applicationId: 'application-1',
        recruiterId: 'another-recruiter',
        atsResumeId: 'ats-resume-1',
      })
    ).rejects.toThrow('Application or ATS access not found');
  });

  it('should reject a different ATS resume ID', async () => {
    await expect(
      useCase.execute({
        applicationId: 'application-1',
        recruiterId: 'recruiter-1',
        atsResumeId: 'another-resume',
      })
    ).rejects.toThrow('Application or ATS access not found');
  });

  it('should reject when the application has no ATS resume ID', async () => {
    const applicationWithoutAts = Application.create({
      id: 'application-2',
      jobId: 'job-1',
      workerId: 'worker-1',
      recruiterId: 'recruiter-1',
      resumeUrl: 'https://example.com/resume.pdf',
      status: 'PENDING',
    });

    vi.mocked(applicationRepository.findById).mockResolvedValue(applicationWithoutAts);

    await expect(
      useCase.execute({
        applicationId: 'application-2',
        recruiterId: 'recruiter-1',
        atsResumeId: 'ats-resume-1',
      })
    ).rejects.toThrow('Application or ATS access not found');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(applicationRepository.findById).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(
      useCase.execute({
        applicationId: 'application-1',
        recruiterId: 'recruiter-1',
        atsResumeId: 'ats-resume-1',
      })
    ).rejects.toThrow('Database connection failed');
  });
});
