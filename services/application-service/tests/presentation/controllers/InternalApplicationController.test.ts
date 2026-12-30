import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';

import { ApplicationError } from '../../../src/application/errors/ApplicationError.js';
import { InternalApplicationController } from '../../../src/presentation/controllers/InternalApplicationController.js';

describe('InternalApplicationController', () => {
  let verifyInterview: { execute: ReturnType<typeof vi.fn> };
  let verifyAts: { execute: ReturnType<typeof vi.fn> };
  let verifyRecruiterWorker: { execute: ReturnType<typeof vi.fn> };
  let verifyMessage: { execute: ReturnType<typeof vi.fn> };

  let controller: InternalApplicationController;
  let req: Request;
  let res: Response;

  const application = {
    id: 'application-1',
    jobId: 'job-1',
    workerId: 'worker-1',
    recruiterId: 'recruiter-1',
    status: 'PENDING',
  };

  beforeEach(() => {
    verifyInterview = { execute: vi.fn().mockResolvedValue(application) };
    verifyAts = { execute: vi.fn().mockResolvedValue(application) };
    verifyRecruiterWorker = { execute: vi.fn().mockResolvedValue(undefined) };
    verifyMessage = { execute: vi.fn().mockResolvedValue(application) };

    controller = new InternalApplicationController(
      verifyInterview as never,
      verifyAts as never,
      verifyRecruiterWorker as never,
      verifyMessage as never
    );

    req = {
      params: { applicationId: 'application-1' },
      body: {},
    } as unknown as Request;

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;
  });

  it('should verify interview application access', async () => {
    req.body = { workerId: 'worker-1' };

    await controller.verifyInterviewAccess(req, res);

    expect(verifyInterview.execute).toHaveBeenCalledWith({
      applicationId: 'application-1',
      workerId: 'worker-1',
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        authorized: true,
        applicationId: 'application-1',
        workerId: 'worker-1',
        jobId: 'job-1',
        recruiterId: 'recruiter-1',
        applicationStatus: 'PENDING',
      },
    });
  });

  it('should reject invalid interview access input', async () => {
    req.body = { workerId: '' };

    await controller.verifyInterviewAccess(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(verifyInterview.execute).not.toHaveBeenCalled();
  });

  it('should return the application error status for interview access', async () => {
    req.body = { workerId: 'worker-1' };
    verifyInterview.execute.mockRejectedValue(
      new ApplicationError('Application not found or access denied', 404)
    );

    await controller.verifyInterviewAccess(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('should verify ATS access', async () => {
    req.body = {
      recruiterId: 'recruiter-1',
      atsResumeId: 'ats-resume-1',
    };

    await controller.verifyAtsAccess(req, res);

    expect(verifyAts.execute).toHaveBeenCalledWith({
      applicationId: 'application-1',
      recruiterId: 'recruiter-1',
      atsResumeId: 'ats-resume-1',
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        authorized: true,
        workerId: 'worker-1',
      },
    });
  });

  it('should verify recruiter access to a worker profile', async () => {
    req.params = {
      recruiterId: 'recruiter-1',
      workerId: 'worker-1',
    };

    await controller.verifyRecruiterWorkerAccess(req, res);

    expect(verifyRecruiterWorker.execute).toHaveBeenCalledWith({
      recruiterId: 'recruiter-1',
      workerId: 'worker-1',
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { authorized: true },
    });
  });

  it('should verify message application access', async () => {
    req.body = { userId: 'worker-1' };

    await controller.verifyMessageAccess(req, res);

    expect(verifyMessage.execute).toHaveBeenCalledWith({
      applicationId: 'application-1',
      userId: 'worker-1',
    });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        authorized: true,
        applicationId: 'application-1',
        jobId: 'job-1',
        workerId: 'worker-1',
        recruiterId: 'recruiter-1',
        applicationStatus: 'PENDING',
      },
    });
  });

  it('should return 500 for unexpected errors', async () => {
    req.body = { userId: 'worker-1' };
    verifyMessage.execute.mockRejectedValue(new Error('Database connection failed'));

    await controller.verifyMessageAccess(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Unable to verify message application access',
    });
  });
});
