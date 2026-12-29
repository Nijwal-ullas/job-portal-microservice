import { beforeEach, describe, expect, it, vi } from 'vitest';

import { StartInterview } from '../../src/application/use-cases/StartInterview.js';
import { InterviewSession } from '../../src/domain/entities/InterviewSession.js';

import type { InterviewQuestion } from '../../src/domain/entities/InterviewQuestion.js';
import type { InterviewSessionRepository } from '../../src/domain/repositories/InterviewSessionRepository.js';
import type { InterviewQuestionGenerator } from '../../src/domain/repositories/InterviewQuestionGenerator.js';
import type {
  HttpApplicationServiceClient,
  InterviewApplication,
} from '../../src/infrastructure/clients/HttpApplicationServiceClient.js';
import type {
  HttpJobServiceClient,
  InterviewJobDetails,
} from '../../src/infrastructure/clients/HttpJobServiceClient.js';

describe('StartInterview', () => {
  let useCase: StartInterview;

  let sessionRepository: {
    save: ReturnType<typeof vi.fn>;
    findByApplicationId: ReturnType<typeof vi.fn>;
  };

  let questionGenerator: {
    generate: ReturnType<typeof vi.fn>;
  };

  let applicationService: {
    verifyApplicationAccess: ReturnType<typeof vi.fn>;
  };

  let jobService: {
    getJobById: ReturnType<typeof vi.fn>;
  };

  let application: InterviewApplication;
  let job: InterviewJobDetails;
  let generatedQuestions: InterviewQuestion[];

  const existingSession = () =>
    InterviewSession.create({
      id: 'session-1',
      applicationId: 'application-1',
      workerId: 'worker-1',
      jobId: 'job-1',
      recruiterId: 'recruiter-1',
      status: 'NOT_STARTED',
      questions: generatedQuestions,
      answers: [],
      currentQuestionNumber: 1,
    });

  beforeEach(() => {
    application = {
      applicationId: 'application-1',
      workerId: 'worker-1',
      jobId: 'job-1',
      recruiterId: 'recruiter-1',
      applicationStatus: 'PENDING',
    };

    job = {
      id: 'job-1',
      recruiterId: 'recruiter-1',
      title: 'Full Stack Developer',
      description: 'Develop web applications',
      skills: ['React', 'Node.js', 'MongoDB'],
      experienceMin: 0,
      experienceMax: 2,
      employmentType: 'FULL_TIME',
      workMode: 'REMOTE',
      status: 'PUBLISHED',
      isArchived: false,
    };

    generatedQuestions = Array.from({ length: 5 }, (_, index) => ({
      questionNumber: index + 1,
      question: `Interview question ${index + 1}`,
      category: index === 0 ? 'Introduction' : 'Technical',
      type: index === 0 ? 'INTRODUCTION' : 'THEORY',
      difficulty: 'EASY',
      expectedSkills: ['JavaScript'],
    })) as InterviewQuestion[];

    sessionRepository = {
      save: vi.fn().mockImplementation(async (session) => session),
      findByApplicationId: vi.fn().mockResolvedValue(null),
    };

    questionGenerator = {
      generate: vi.fn().mockResolvedValue(generatedQuestions),
    };

    applicationService = {
      verifyApplicationAccess: vi.fn().mockResolvedValue(application),
    };

    jobService = {
      getJobById: vi.fn().mockResolvedValue(job),
    };

    useCase = new StartInterview(
      sessionRepository as unknown as InterviewSessionRepository,
      questionGenerator as unknown as InterviewQuestionGenerator,
      applicationService as unknown as HttpApplicationServiceClient,
      jobService as unknown as HttpJobServiceClient
    );
  });

  const execute = (
    input = {
      applicationId: 'application-1',
      workerId: 'worker-1',
    }
  ) => useCase.execute(input);

  it('should create and save a new interview session', async () => {
    const result = await execute();

    expect(result.resumed).toBe(false);
    expect(result.session).toBeInstanceOf(InterviewSession);
    expect(result.session.applicationId).toBe('application-1');
    expect(result.session.workerId).toBe('worker-1');
    expect(result.session.questions).toHaveLength(5);
    expect(result.session.status).toBe('NOT_STARTED');
    expect(sessionRepository.save).toHaveBeenCalledOnce();
  });

  it('should reject an empty application ID', async () => {
    await expect(execute({ applicationId: '   ', workerId: 'worker-1' })).rejects.toThrow(
      'Application ID is required'
    );

    expect(applicationService.verifyApplicationAccess).not.toHaveBeenCalled();
  });

  it('should reject an empty worker ID', async () => {
    await expect(execute({ applicationId: 'application-1', workerId: '   ' })).rejects.toThrow(
      'Worker ID is required'
    );

    expect(applicationService.verifyApplicationAccess).not.toHaveBeenCalled();
  });

  it('should verify application access using the supplied IDs', async () => {
    await execute();

    expect(applicationService.verifyApplicationAccess).toHaveBeenCalledWith(
      'application-1',
      'worker-1'
    );
  });

  it.each(['PENDING', 'SHORTLISTED', 'INTERVIEW'])(
    'should allow an application with status %s',
    async (status) => {
      application.applicationStatus = status;

      await expect(execute()).resolves.toMatchObject({
        resumed: false,
      });
    }
  );

  it.each(['REJECTED', 'WITHDRAWN', 'ACCEPTED', 'COMPLETED'])(
    'should reject an application with status %s',
    async (status) => {
      application.applicationStatus = status;

      await expect(execute()).rejects.toThrow('Interview is not available for this application');

      expect(sessionRepository.findByApplicationId).not.toHaveBeenCalled();
    }
  );

  it('should propagate application verification errors', async () => {
    applicationService.verifyApplicationAccess.mockRejectedValue(
      new Error('Application access denied')
    );

    await expect(execute()).rejects.toThrow('Application access denied');

    expect(jobService.getJobById).not.toHaveBeenCalled();
  });

  it('should return an existing session without generating questions again', async () => {
    const session = existingSession();

    sessionRepository.findByApplicationId.mockResolvedValue(session);

    const result = await execute();

    expect(result).toEqual({
      session,
      resumed: true,
    });

    expect(jobService.getJobById).not.toHaveBeenCalled();
    expect(questionGenerator.generate).not.toHaveBeenCalled();
    expect(sessionRepository.save).not.toHaveBeenCalled();
  });

  it('should fetch the job using the application job ID', async () => {
    await execute();

    expect(jobService.getJobById).toHaveBeenCalledWith('job-1');
  });

  it('should reject a job owned by another recruiter', async () => {
    job.recruiterId = 'another-recruiter';

    await expect(execute()).rejects.toThrow('This job is not available for an interview');

    expect(questionGenerator.generate).not.toHaveBeenCalled();
  });

  it('should reject a job that is not published', async () => {
    job.status = 'CLOSED';

    await expect(execute()).rejects.toThrow('This job is not available for an interview');

    expect(questionGenerator.generate).not.toHaveBeenCalled();
  });

  it('should reject an archived job', async () => {
    job.isArchived = true;

    await expect(execute()).rejects.toThrow('This job is not available for an interview');

    expect(questionGenerator.generate).not.toHaveBeenCalled();
  });

  it('should propagate job service errors', async () => {
    jobService.getJobById.mockRejectedValue(new Error('Job service unavailable'));

    await expect(execute()).rejects.toThrow('Job service unavailable');
  });

  it.each([
    [0, 1, 'EASY'],
    [1, 2, 'MEDIUM'],
    [4, 6, 'HARD'],
  ])(
    'should generate questions with %s-%s years experience at %s difficulty',
    async (min, max, difficulty) => {
      job.experienceMin = min;
      job.experienceMax = max;

      await execute();

      expect(questionGenerator.generate).toHaveBeenCalledWith(
        job.title,
        expect.stringContaining(job.description),
        difficulty
      );
    }
  );

  it('should include job details and required skills in the generated prompt', async () => {
    await execute();

    const [, description] = questionGenerator.generate.mock.calls[0];

    expect(description).toContain('Full Stack Developer');
    expect(description).toContain('Develop web applications');
    expect(description).toContain('React, Node.js, MongoDB');
    expect(description).toContain('0 to 2 years');
    expect(description).toContain('FULL_TIME');
    expect(description).toContain('REMOTE');
  });

  it('should reject invalid experience requirements', async () => {
    job.experienceMin = -1;

    await expect(execute()).rejects.toThrow('Invalid job experience requirements');

    expect(questionGenerator.generate).not.toHaveBeenCalled();
  });

  it.each([0, 4, 6])('should reject generated question count of %s', async (count) => {
    const questions = Array.from({ length: count }, (_, index) => ({
      ...generatedQuestions[index % generatedQuestions.length],
      questionNumber: index + 1,
    }));

    questionGenerator.generate.mockResolvedValue(questions);

    await expect(execute()).rejects.toThrow('AI must generate exactly five interview questions');

    expect(sessionRepository.save).not.toHaveBeenCalled();
  });

  it('should map generated questions to sequential question numbers', async () => {
    const result = await execute();

    expect(result.session.questions.map((question) => question.questionNumber)).toEqual([
      1, 2, 3, 4, 5,
    ]);
  });

  it('should use application data when creating the session', async () => {
    application.workerId = 'verified-worker';
    application.jobId = 'verified-job';
    application.recruiterId = 'verified-recruiter';
    application.applicationId = 'verified-application';

    job.recruiterId = 'verified-recruiter';

    const result = await execute();

    expect(result.session.workerId).toBe('verified-worker');
    expect(result.session.jobId).toBe('verified-job');
    expect(result.session.recruiterId).toBe('verified-recruiter');
    expect(result.session.applicationId).toBe('verified-application');
  });

  it('should return the concurrently created session if saving fails', async () => {
    const concurrentSession = existingSession();

    sessionRepository.save.mockRejectedValue(new Error('Duplicate key'));

    sessionRepository.findByApplicationId
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(concurrentSession);

    const result = await execute();

    expect(result).toEqual({
      session: concurrentSession,
      resumed: true,
    });

    expect(sessionRepository.findByApplicationId).toHaveBeenCalledTimes(2);
  });

  it('should propagate save errors when no concurrent session exists', async () => {
    sessionRepository.save.mockRejectedValue(new Error('Database unavailable'));

    await expect(execute()).rejects.toThrow('Database unavailable');

    expect(sessionRepository.findByApplicationId).toHaveBeenCalledTimes(2);
  });

  it('should propagate the original save error if checking for a concurrent session fails', async () => {
    const saveError = new Error('Database unavailable');

    sessionRepository.save.mockRejectedValue(saveError);

    sessionRepository.findByApplicationId
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error('Database lookup failed'));

    await expect(execute()).rejects.toBe(saveError);
  });
});
