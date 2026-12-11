import type { Request, Response } from 'express';
import { GetAllWorkers } from '../../application/use-cases/GetAllWorkers.js';
import { UpdateWorkerAccountStatus } from '../../application/use-cases/UpdateWorkerAccountStatus.js';

export class AdminWorkerController {
  constructor(
    private readonly getAllWorkers: GetAllWorkers,
    private readonly updateWorkerAccountStatus: UpdateWorkerAccountStatus
  ) {}

  getAll = async (_req: Request, res: Response): Promise<void> => {
    try {
      const workers = await this.getAllWorkers.execute();

      res.status(200).json({
        success: true,
        data: workers.map((worker) => ({
          id: worker.id,
          name: worker.name,
          email: worker.email,
          role: worker.role,
          accountStatus: worker.accountStatus,
          suspensionReason: worker.suspensionReason,
        })),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch workers',
      });
    }
  };

  updateStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const { accountStatus, reason } = req.body;
      const workerId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

      if (!['ACTIVE', 'SUSPENDED'].includes(accountStatus)) {
        res.status(400).json({
          success: false,
          message: 'Account status must be ACTIVE or SUSPENDED',
        });
        return;
      }

      const worker = await this.updateWorkerAccountStatus.execute(workerId, accountStatus, reason);

      res.status(200).json({
        success: true,
        message:
          accountStatus === 'SUSPENDED'
            ? 'Worker suspended successfully'
            : 'Worker restored successfully',
        data: {
          id: worker.id,
          name: worker.name,
          email: worker.email,
          accountStatus: worker.accountStatus,
          suspensionReason: worker.suspensionReason,
        },
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update worker',
      });
    }
  };
}
