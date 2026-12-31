import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CalculateJobMatch } from '../../../src/application/use-cases/CalculateJobMatch.js';

import type { JobMatchRepository } from '../../../src/domain/repositories/JobMatchRepository.js';
import type { JobMatcher } from '../../../src/application/interfaces/JobMatcher.js';
import type { JobServiceClient } from '../../../src/application/interfaces/JobServiceClient.js';
import type { ProfileServiceClient } from '../../../src/application/interfaces/ProfileServiceClient.js';
import type { ResumeDocumentReader } from '../../../src/application/interfaces/ResumeDocumentReader.js';
import type { ResumeTextExtractor } from '../../../src/application/interfaces/ResumeTextExtractor.js';
import type { JobMatchAnalysis } from '../../../src/domain/entities/JobMatchAnalysis.js';

describe('CalculateJobMatch', () => {
  let useCase: CalculateJobMatch;

  const resumeUrl = 'https://res.cloudinary.com/demo/raw/upload/resume.pdf';

  const analysis: JobMatchAnalysis = {
    matchPercentage: 85,
    matchingSkills: ['React', 'Node.js'],
    missingSkills: ['Docker'],
    additionalSkills: ['Git'],
    experienceMatch: {
      candidateExperience: '3 years',
      requiredExperience: '2-4 years',
      isMatch: true,
      explanation: 'Experience meets requirements.',
    },
    strengths: ['React experience'],
    weaknesses: ['Missing Docker'],
    recommendations: ['Learn Docker'],
    summary: 'Good job match.',
  };

  const job = {
    id: 'job-1',
    title: 'Full Stack Developer',
    description: 'React and Node.js developer.',
    skills: ['React', 'Node.js'],
    experienceMin: 2,
    experienceMax: 4,
    employmentType: 'FULL_TIME',
    workMode: 'REMOTE',
    status: 'PUBLISHED',
  };

  const resumeBuffer = Buffer.from('%PDF-1.7 test resume content');

  let profileServiceClient: {
    getMyWorkerProfile: ReturnType<typeof vi.fn>;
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
    findByWorkerAndResume: ReturnType<typeof vi.fn>;
  };

  let resumeParser: {
    extractText: ReturnType<typeof vi.fn>;
  };

  let resumeDocumentReader: {
    download: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    profileServiceClient = {
      getMyWorkerProfile: vi.fn().mockResolvedValue({
        userId: 'worker-1',
        resumeUrl,
      }),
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
      findByWorkerAndResume: vi.fn().mockResolvedValue([]),
    };

    resumeParser = {
      extractText: vi
        .fn()
        .mockResolvedValue('Candidate has React and Node.js experience. '.repeat(3)),
    };

    resumeDocumentReader = {
      download: vi.fn().mockResolvedValue({
        buffer: resumeBuffer,
        mimeType: 'application/pdf',
      }),
    };

    useCase = new CalculateJobMatch(
      jobServiceClient as unknown as JobServiceClient,
      jobMatcher as unknown as JobMatcher,
      jobMatchRepository as unknown as JobMatchRepository,
      profileServiceClient as unknown as ProfileServiceClient,
      resumeDocumentReader as unknown as ResumeDocumentReader,
      resumeParser as unknown as ResumeTextExtractor
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should calculate job match successfully', async () => {
    const result = await useCase.execute('worker-1', 'job-1', 'access-token');

    expect(result).toEqual(analysis);
    expect(jobMatcher.match).toHaveBeenCalledTimes(1);
    expect(jobMatchRepository.save).toHaveBeenCalledTimes(1);
  });

  it('should reject an empty worker ID', async () => {
    await expect(useCase.execute('', 'job-1', 'access-token')).rejects.toThrow(
      'Worker ID and Job ID are required.'
    );
  });

  it('should reject an empty job ID', async () => {
    await expect(useCase.execute('worker-1', '', 'access-token')).rejects.toThrow(
      'Worker ID and Job ID are required.'
    );
  });

  it('should reject an empty access token', async () => {
    await expect(useCase.execute('worker-1', 'job-1', '')).rejects.toThrow(
      'Access token is required.'
    );
  });

  it('should reject whitespace-only IDs', async () => {
    await expect(useCase.execute('   ', 'job-1', 'access-token')).rejects.toThrow(
      'Worker ID and Job ID are required.'
    );
  });

  it('should pass the access token to profile service', async () => {
    await useCase.execute('worker-1', 'job-1', 'my-token');

    expect(profileServiceClient.getMyWorkerProfile).toHaveBeenCalledWith('my-token');
  });

  it('should reject a profile belonging to another worker', async () => {
    profileServiceClient.getMyWorkerProfile.mockResolvedValue({
      userId: 'another-worker',
      resumeUrl,
    });

    await expect(useCase.execute('worker-1', 'job-1', 'access-token')).rejects.toThrow(
      'Worker profile does not match authenticated user.'
    );

    expect(resumeDocumentReader.download).not.toHaveBeenCalled();
  });

  it('should reject a missing profile resume', async () => {
    profileServiceClient.getMyWorkerProfile.mockResolvedValue({
      userId: 'worker-1',
    });

    await expect(useCase.execute('worker-1', 'job-1', 'access-token')).rejects.toThrow(
      'Please upload your resume'
    );

    expect(resumeDocumentReader.download).not.toHaveBeenCalled();
  });

  it('should pass the profile resume URL to the document reader', async () => {
    await useCase.execute('worker-1', 'job-1', 'access-token');

    expect(resumeDocumentReader.download).toHaveBeenCalledWith(resumeUrl);
  });

  it('should propagate resume download errors', async () => {
    resumeDocumentReader.download.mockRejectedValue(
      new Error('Unable to download your profile resume.')
    );

    await expect(useCase.execute('worker-1', 'job-1', 'access-token')).rejects.toThrow(
      'Unable to download your profile resume.'
    );

    expect(resumeParser.extractText).not.toHaveBeenCalled();
  });

  it('should pass the downloaded document to the resume parser', async () => {
    await useCase.execute('worker-1', 'job-1', 'access-token');

    expect(resumeParser.extractText).toHaveBeenCalledWith(resumeBuffer, 'application/pdf');
  });

  it('should support different document MIME types returned by the reader', async () => {
    const docxBuffer = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x01, 0x02]);

    resumeDocumentReader.download.mockResolvedValue({
      buffer: docxBuffer,
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    await useCase.execute('worker-1', 'job-1', 'access-token');

    expect(resumeParser.extractText).toHaveBeenCalledWith(
      docxBuffer,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
  });

  it('should propagate resume parsing errors', async () => {
    resumeParser.extractText.mockRejectedValue(new Error('Unable to parse resume'));

    await expect(useCase.execute('worker-1', 'job-1', 'access-token')).rejects.toThrow(
      'Unable to parse resume'
    );
  });

  it('should reject unpublished jobs', async () => {
    jobServiceClient.getJobById.mockResolvedValue({
      ...job,
      status: 'CLOSED',
    });

    await expect(useCase.execute('worker-1', 'job-1', 'access-token')).rejects.toThrow(
      'Job is not currently available.'
    );

    expect(jobMatcher.match).not.toHaveBeenCalled();
  });

  it('should return cached match without invoking AI matcher', async () => {
    const cachedMatch = {
      analysis,
    };

    jobMatchRepository.find.mockResolvedValue(cachedMatch);

    const result = await useCase.execute('worker-1', 'job-1', 'access-token');

    expect(result).toEqual(analysis);
    expect(jobMatcher.match).not.toHaveBeenCalled();
    expect(jobMatchRepository.save).not.toHaveBeenCalled();
  });

  it('should save a new match with the correct worker and job IDs', async () => {
    await useCase.execute('worker-1', 'job-1', 'access-token');

    const savedMatch = jobMatchRepository.save.mock.calls[0][0];

    expect(savedMatch.workerId).toBe('worker-1');
    expect(savedMatch.jobId).toBe('job-1');
    expect(savedMatch.resumeId).toMatch(/^profile:[a-f0-9]{64}$/);
    expect(savedMatch.analysis).toEqual(analysis);
  });

  it('should propagate AI matching errors', async () => {
    jobMatcher.match.mockRejectedValue(new Error('AI matching failed'));

    await expect(useCase.execute('worker-1', 'job-1', 'access-token')).rejects.toThrow(
      'AI matching failed'
    );
  });

  it('should propagate cache lookup errors', async () => {
    jobMatchRepository.find.mockRejectedValue(new Error('Database unavailable'));

    await expect(useCase.execute('worker-1', 'job-1', 'access-token')).rejects.toThrow(
      'Database unavailable'
    );
  });

  it('should propagate cache save errors', async () => {
    jobMatchRepository.save.mockRejectedValue(new Error('Database save failed'));

    await expect(useCase.execute('worker-1', 'job-1', 'access-token')).rejects.toThrow(
      'Database save failed'
    );
  });

  it('should retrieve saved matches for the current resume', async () => {
    const savedMatches = [{ analysis }];

    jobMatchRepository.findByWorkerAndResume.mockResolvedValue(savedMatches);

    const result = await useCase.getSavedMatches('worker-1', 'access-token');

    expect(result).toEqual(savedMatches);
    expect(jobMatchRepository.findByWorkerAndResume).toHaveBeenCalledWith(
      'worker-1',
      expect.stringMatching(/^profile:[a-f0-9]{64}$/)
    );
  });

  it('should return an empty array when the worker has no resume', async () => {
    profileServiceClient.getMyWorkerProfile.mockResolvedValue({
      userId: 'worker-1',
    });

    const result = await useCase.getSavedMatches('worker-1', 'access-token');

    expect(result).toEqual([]);
    expect(resumeDocumentReader.download).not.toHaveBeenCalled();
    expect(jobMatchRepository.findByWorkerAndResume).not.toHaveBeenCalled();
  });

  it('should reject saved matches for another worker', async () => {
    profileServiceClient.getMyWorkerProfile.mockResolvedValue({
      userId: 'another-worker',
      resumeUrl,
    });

    await expect(useCase.getSavedMatches('worker-1', 'access-token')).rejects.toThrow(
      'Worker profile does not match authenticated user.'
    );

    expect(resumeDocumentReader.download).not.toHaveBeenCalled();
  });

  it('should propagate saved match repository errors', async () => {
    jobMatchRepository.findByWorkerAndResume.mockRejectedValue(
      new Error('Unable to retrieve saved matches')
    );

    await expect(useCase.getSavedMatches('worker-1', 'access-token')).rejects.toThrow(
      'Unable to retrieve saved matches'
    );
  });
});
