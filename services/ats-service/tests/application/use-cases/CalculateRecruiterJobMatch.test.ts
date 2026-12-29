import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CalculateRecruiterJobMatch } from '../../../src/application/use-cases/CalculateRecruiterJobMatch.js';

import { Resume } from '../../../src/domain/entities/Resume.js';
import { JobMatch } from '../../../src/domain/entities/JobMatch.js';

import type { ResumeRepository } from '../../../src/domain/repositories/ResumeRepository.js';
import type { JobMatchRepository } from '../../../src/domain/repositories/JobMatchRepository.js';

import type { JobMatcher } from '../../../src/application/interfaces/JobMatcher.js';
import type { JobServiceClient } from '../../../src/application/interfaces/JobServiceClient.js';
import type { ApplicationServiceClient } from '../../../src/application/interfaces/ApplicationServiceClient.js';

import type { JobMatchAnalysis } from '../../../src/domain/entities/JobMatchAnalysis.js';

describe('CalculateRecruiterJobMatch', () => {
  let useCase: CalculateRecruiterJobMatch;

  const analysis: JobMatchAnalysis = {
    matchPercentage: 85,
    matchingSkills: ['React', 'Node.js'],
    missingSkills: ['Docker'],
    additionalSkills: ['Git'],
    experienceMatch: {
      candidateExperience: '3 years',
      requiredExperience: '2-4 years',
      isMatch: true,
      explanation: 'Candidate experience meets the requirement.',
    },
    strengths: ['Strong frontend experience'],
    weaknesses: ['Missing Docker'],
    recommendations: ['Learn Docker'],
    summary: 'Good candidate match.',
  };

  const application = {
    id: 'application-1',
    jobId: 'job-1',
    workerId: 'worker-1',
    recruiterId: 'recruiter-1',
    atsResumeId: 'resume-1',
    resumeUrl: 'https://example.com/resume.pdf',
  };

  const job = {
    id: 'job-1',
    title: 'Full Stack Developer',
    description: 'React and Node.js developer required.',
    skills: ['React', 'Node.js', 'Docker'],
    experienceMin: 2,
    experienceMax: 4,
    employmentType: 'FULL_TIME',
    workMode: 'REMOTE',
    status: 'PUBLISHED',
  };

  const resume = new Resume({
    id: 'resume-1',
    userId: 'worker-1',
    originalName: 'resume.pdf',
    mimeType: 'application/pdf',
    size: 1000,
    extractedText: 'Candidate has React and Node.js experience.',
  });

  let resumeRepository: {
    findById: ReturnType<typeof vi.fn>;
  };

  let jobServiceClient: {
    getJobById: ReturnType<typeof vi.fn>;
  };

  let jobMatcher: {
    match: ReturnType<typeof vi.fn>;
  };

  let jobMatchRepository: {
    find: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };

  let applicationServiceClient: {
    getApplicationById: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    resumeRepository = {
      findById: vi.fn().mockResolvedValue(resume),
    };

    jobServiceClient = {
      getJobById: vi.fn().mockResolvedValue(job),
    };

    jobMatcher = {
      match: vi.fn().mockResolvedValue(analysis),
    };

    jobMatchRepository = {
      find: vi.fn().mockResolvedValue(null),
      save: vi.fn().mockImplementation(async (match) => match),
    };

    applicationServiceClient = {
      getApplicationById: vi.fn().mockResolvedValue(application),
    };

    useCase = new CalculateRecruiterJobMatch(
      resumeRepository as unknown as ResumeRepository,
      jobServiceClient as unknown as JobServiceClient,
      jobMatcher as unknown as JobMatcher,
      jobMatchRepository as unknown as JobMatchRepository,
      applicationServiceClient as unknown as ApplicationServiceClient
    );
  });

  it('should calculate recruiter job match successfully', async () => {
    const result = await useCase.execute('application-1', 'recruiter-1', 'access-token');

    expect(result.matchPercentage).toBe(85);
    expect(result.matchingSkills).toEqual(['React', 'Node.js']);
    expect(result.missingSkills).toEqual(['Docker']);
    expect(result.summary).toBe('Good candidate match.');
  });

  it('should reject an empty application ID', async () => {
    await expect(useCase.execute('', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Application ID and recruiter ID are required'
    );
  });

  it('should reject an empty recruiter ID', async () => {
    await expect(useCase.execute('application-1', '', 'access-token')).rejects.toThrow(
      'Application ID and recruiter ID are required'
    );
  });

  it('should reject an empty access token', async () => {
    await expect(useCase.execute('application-1', 'recruiter-1', '')).rejects.toThrow(
      'Access token is required'
    );
  });

  it('should reject whitespace-only identifiers', async () => {
    await expect(useCase.execute('   ', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Application ID and recruiter ID are required'
    );

    await expect(useCase.execute('application-1', '   ', 'access-token')).rejects.toThrow(
      'Application ID and recruiter ID are required'
    );
  });

  it('should pass the access token to the application service', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'my-access-token');

    expect(applicationServiceClient.getApplicationById).toHaveBeenCalledWith(
      'application-1',
      'my-access-token'
    );
  });

  it('should reject access by another recruiter', async () => {
    await expect(
      useCase.execute('application-1', 'another-recruiter', 'access-token')
    ).rejects.toThrow('You are not authorized to view this application');

    expect(resumeRepository.findById).not.toHaveBeenCalled();
    expect(jobServiceClient.getJobById).not.toHaveBeenCalled();
  });

  it('should reject an application without an ATS resume ID', async () => {
    applicationServiceClient.getApplicationById.mockResolvedValue({
      ...application,
      atsResumeId: undefined,
    });

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Applicant has not uploaded an ATS resume'
    );
  });

  it('should retrieve the resume using the applicant worker ID', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    expect(resumeRepository.findById).toHaveBeenCalledWith('resume-1', 'worker-1');
  });

  it('should reject when the applicant resume does not exist', async () => {
    resumeRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Applicant resume could not be found'
    );
  });

  it('should reject a resume without an ID', async () => {
    resumeRepository.findById.mockResolvedValue(
      new Resume({
        userId: 'worker-1',
        originalName: 'resume.pdf',
        mimeType: 'application/pdf',
        size: 1000,
        extractedText: 'Resume text',
      })
    );

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Applicant resume could not be found'
    );
  });

  it('should calculate and save a new job match when cache is empty', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    expect(jobMatcher.match).toHaveBeenCalledWith(
      resume.extractedText,
      expect.objectContaining({
        title: job.title,
        skills: job.skills,
      })
    );

    expect(jobMatchRepository.save).toHaveBeenCalledTimes(1);

    const savedMatch = jobMatchRepository.save.mock.calls[0][0];

    expect(savedMatch).toBeInstanceOf(JobMatch);
    expect(savedMatch.workerId).toBe('worker-1');
    expect(savedMatch.jobId).toBe('job-1');
    expect(savedMatch.resumeId).toBe('resume-1');
    expect(savedMatch.analysis).toEqual(analysis);
    expect(savedMatch.jobFingerprint).toMatch(/^[a-f0-9]{64}$/);
  });

  it('should return cached analysis without calling the matcher again', async () => {
    const cachedMatch = new JobMatch({
      workerId: 'worker-1',
      jobId: 'job-1',
      resumeId: 'resume-1',
      analysis,
      jobFingerprint: 'existing-fingerprint',
    });

    jobMatchRepository.find.mockResolvedValue(cachedMatch);

    const result = await useCase.execute('application-1', 'recruiter-1', 'access-token');

    expect(result.matchPercentage).toBe(85);
    expect(jobMatcher.match).not.toHaveBeenCalled();
    expect(jobMatchRepository.save).not.toHaveBeenCalled();
  });

  it('should use the correct identifiers when searching the cache', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    expect(jobMatchRepository.find).toHaveBeenCalledWith(
      'worker-1',
      'job-1',
      'resume-1',
      expect.stringMatching(/^[a-f0-9]{64}$/)
    );
  });

  it('should generate a different fingerprint when job details change', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    const firstFingerprint = jobMatchRepository.find.mock.calls[0][3];

    jobServiceClient.getJobById.mockResolvedValue({
      ...job,
      title: 'Senior Full Stack Developer',
    });

    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    const secondFingerprint = jobMatchRepository.find.mock.calls[1][3];

    expect(secondFingerprint).not.toBe(firstFingerprint);
  });

  it('should propagate application service errors', async () => {
    applicationServiceClient.getApplicationById.mockRejectedValue(
      new Error('Application service unavailable')
    );

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Application service unavailable'
    );
  });

  it('should propagate resume repository errors', async () => {
    resumeRepository.findById.mockRejectedValue(new Error('Database unavailable'));

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Database unavailable'
    );
  });

  it('should propagate job service errors', async () => {
    jobServiceClient.getJobById.mockRejectedValue(new Error('Job service unavailable'));

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Job service unavailable'
    );
  });

  it('should propagate job matcher errors', async () => {
    jobMatcher.match.mockRejectedValue(new Error('AI matching failed'));

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'AI matching failed'
    );
  });

  it('should propagate cache lookup errors', async () => {
    jobMatchRepository.find.mockRejectedValue(new Error('Cache lookup failed'));

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Cache lookup failed'
    );
  });

  it('should propagate cache save errors', async () => {
    jobMatchRepository.save.mockRejectedValue(new Error('Cache save failed'));

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Cache save failed'
    );
  });
});
