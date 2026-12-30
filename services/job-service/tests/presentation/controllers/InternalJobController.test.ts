import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';

import { InternalJobController } from '../../../src/presentation/controllers/InternalJobController.js';
import type { GetJobById } from '../../../src/application/use-cases/GetJobById.js';

describe('InternalJobController', () => {
  let getJobById: GetJobById;
  let controller: InternalJobController;
  let req: Request;
  let res: Response;

  beforeEach(() => {
    getJobById = {
      execute: vi.fn().mockResolvedValue({
        id: 'job-123',
        title: 'Full Stack Developer',
      }),
    } as unknown as GetJobById;

    controller = new InternalJobController(getJobById);

    req = {
      params: {
        jobId: 'job-123',
      },
    } as unknown as Request;

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;
  });

  it('should return job ID and title when the job exists', async () => {
    await controller.getDetails(req, res);

    expect(getJobById.execute).toHaveBeenCalledWith('job-123');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        id: 'job-123',
        title: 'Full Stack Developer',
      },
    });
  });

  it('should reject an empty job ID', async () => {
    req.params = { jobId: '   ' };

    await controller.getDetails(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(getJobById.execute).not.toHaveBeenCalled();
  });

  it('should return 404 when the job does not exist', async () => {
    vi.mocked(getJobById.execute).mockRejectedValue(new Error('Job not found'));

    await controller.getDetails(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Job not found',
    });
  });

  it('should return 500 when an unexpected error occurs', async () => {
    vi.mocked(getJobById.execute).mockRejectedValue(new Error('Database connection failed'));

    await controller.getDetails(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Unable to retrieve job details',
    });
  });
});
