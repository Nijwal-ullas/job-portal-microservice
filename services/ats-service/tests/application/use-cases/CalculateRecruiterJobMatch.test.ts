import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CalculateRecruiterJobMatch } from '../../../src/application/use-cases/CalculateRecruiterJobMatch.js';
import { JobMatch } from '../../../src/domain/entities/JobMatch.js';

import type { JobMatchRepository } from '../../../src/domain/repositories/JobMatchRepository.js';
import type { JobMatcher } from '../../../src/application/interfaces/JobMatcher.js';
import type { JobServiceClient } from '../../../src/application/interfaces/JobServiceClient.js';
import type { ApplicationServiceClient } from '../../../src/application/interfaces/ApplicationServiceClient.js';
import type { ProfileServiceClient } from '../../../src/application/interfaces/ProfileServiceClient.js';
import type { ResumeDocumentReader } from '../../../src/application/interfaces/ResumeDocumentReader.js';
import type { ResumeTextExtractor } from '../../../src/application/interfaces/ResumeTextExtractor.js';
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
    resumeUrl: 'https://example.com/old-resume.pdf',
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

  const documentBuffer = Buffer.from('current applicant resume content');
  const resumeUrl = 'https://example.com/current-resume.pdf';
  const extractedText = 'Candidate has React and Node.js experience.';
  const resumeId = `profile:${createHash('sha256').update(documentBuffer).digest('hex')}`;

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

  let profileServiceClient: {
    getWorkerProfile: ReturnType<typeof vi.fn>;
  };

  let resumeDocumentReader: {
    download: ReturnType<typeof vi.fn>;
  };

  let resumeParser: {
    extractText: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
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

    profileServiceClient = {
      getWorkerProfile: vi.fn().mockResolvedValue({
        userId: 'worker-1',
        resumeUrl,
      }),
    };

    resumeDocumentReader = {
      download: vi.fn().mockResolvedValue({
        buffer: documentBuffer,
        mimeType: 'application/pdf',
      }),
    };

    resumeParser = {
      extractText: vi.fn().mockResolvedValue(extractedText),
    };

    useCase = new CalculateRecruiterJobMatch(
      jobServiceClient as unknown as JobServiceClient,
      jobMatcher as unknown as JobMatcher,
      jobMatchRepository as unknown as JobMatchRepository,
      applicationServiceClient as unknown as ApplicationServiceClient,
      profileServiceClient as unknown as ProfileServiceClient,
      resumeDocumentReader as unknown as ResumeDocumentReader,
      resumeParser as unknown as ResumeTextExtractor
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

    expect(profileServiceClient.getWorkerProfile).not.toHaveBeenCalled();
    expect(resumeDocumentReader.download).not.toHaveBeenCalled();
    expect(jobServiceClient.getJobById).not.toHaveBeenCalled();
  });

  it('should retrieve the applicant profile using the worker ID and access token', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    expect(profileServiceClient.getWorkerProfile).toHaveBeenCalledWith('worker-1', 'access-token');
  });

  it('should reject a profile belonging to a different worker', async () => {
    profileServiceClient.getWorkerProfile.mockResolvedValue({
      userId: 'another-worker',
      resumeUrl,
    });

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Applicant profile does not match application worker'
    );

    expect(resumeDocumentReader.download).not.toHaveBeenCalled();
  });

  it('should reject when the applicant has no current profile resume', async () => {
    profileServiceClient.getWorkerProfile.mockResolvedValue({
      userId: 'worker-1',
      resumeUrl: undefined,
    });

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Applicant has not uploaded a resume to their worker profile'
    );

    expect(resumeDocumentReader.download).not.toHaveBeenCalled();
  });

  it('should download the current profile resume instead of the application resume URL', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    expect(resumeDocumentReader.download).toHaveBeenCalledWith(resumeUrl);
    expect(resumeDocumentReader.download).not.toHaveBeenCalledWith(application.resumeUrl);
  });

  it('should extract text from the downloaded resume', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    expect(resumeParser.extractText).toHaveBeenCalledWith(documentBuffer, 'application/pdf');
  });

  it('should calculate and save a new job match when cache is empty', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    expect(jobMatcher.match).toHaveBeenCalledWith(
      extractedText,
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
    expect(savedMatch.resumeId).toBe(resumeId);
    expect(savedMatch.analysis).toEqual(analysis);
    expect(savedMatch.jobFingerprint).toMatch(/^[a-f0-9]{64}$/);
  });

  it('should return cached analysis without calling the matcher again', async () => {
    const cachedMatch = new JobMatch({
      workerId: 'worker-1',
      jobId: 'job-1',
      resumeId,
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
      resumeId,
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

  it('should generate a different resume ID when the current resume changes', async () => {
    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    const firstResumeId = jobMatchRepository.find.mock.calls[0][2];

    const updatedBuffer = Buffer.from('updated applicant resume content');

    resumeDocumentReader.download.mockResolvedValue({
      buffer: updatedBuffer,
      mimeType: 'application/pdf',
    });

    await useCase.execute('application-1', 'recruiter-1', 'access-token');

    const secondResumeId = jobMatchRepository.find.mock.calls[1][2];

    expect(secondResumeId).not.toBe(firstResumeId);
  });

  it('should propagate application service errors', async () => {
    applicationServiceClient.getApplicationById.mockRejectedValue(
      new Error('Application service unavailable')
    );

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Application service unavailable'
    );
  });

  it('should propagate profile service errors', async () => {
    profileServiceClient.getWorkerProfile.mockRejectedValue(
      new Error('Profile service unavailable')
    );

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Profile service unavailable'
    );
  });

  it('should propagate resume download errors', async () => {
    resumeDocumentReader.download.mockRejectedValue(new Error('Resume download failed'));

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Resume download failed'
    );
  });

  it('should propagate resume parsing errors', async () => {
    resumeParser.extractText.mockRejectedValue(new Error('Resume parsing failed'));

    await expect(useCase.execute('application-1', 'recruiter-1', 'access-token')).rejects.toThrow(
      'Resume parsing failed'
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
