import type { Request, Response } from 'express';

import { CreateWorkerProfile } from '../../application/use-cases/CreateWorkerProfile.js';
import { GetWorkerProfile } from '../../application/use-cases/GetWorkerProfile.js';
import { UpdateWorkerProfile } from '../../application/use-cases/UpdateWorkerProfile.js';

export class WorkerProfileController {
  constructor(
    private readonly createWorkerProfile: CreateWorkerProfile,
    private readonly getWorkerProfile: GetWorkerProfile,
    private readonly updateWorkerProfile: UpdateWorkerProfile
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = res.locals.user.userId;

      const profile = await this.createWorkerProfile.execute({
        ...req.body,
        userId,
      });

      res.status(201).json({
        success: true,
        message: 'Worker profile created successfully',
        data: profile,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };

  get = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = res.locals.user.userId;

      const profile = await this.getWorkerProfile.execute(userId);

      res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = res.locals.user.userId;

      const profile = await this.updateWorkerProfile.execute({
        ...req.body,
        userId,
      });

      res.status(200).json({
        success: true,
        message: 'Worker profile updated successfully',
        data: profile,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };
}
