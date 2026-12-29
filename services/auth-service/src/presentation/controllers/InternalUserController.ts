import type { Request, Response } from 'express';
import type { GetInternalUserStatus } from '../../application/use-cases/GetInternalUserStatus.js';
import type { GetActiveAdmins } from '../../application/use-cases/GetActiveAdmins.js';

export class InternalUserController {
  constructor(
    private readonly getInternalUserStatus: GetInternalUserStatus,
    private readonly getActiveAdminsUseCase: GetActiveAdmins
  ) {}

  getUserStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;

      const user = await this.getInternalUserStatus.execute(userId);

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          userId: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          accountStatus: user.accountStatus,
        },
      });
    } catch {
      res.status(500).json({
        success: false,
        message: 'Unable to verify account status',
      });
    }
  };

  getActiveAdmins = async (_req: Request, res: Response): Promise<void> => {
    try {
      const admins = await this.getActiveAdminsUseCase.execute();

      res.status(200).json({
        success: true,
        data: admins.map((admin) => ({
          userId: admin.id,
        })),
      });
    } catch (error) {
      console.error('Internal admin lookup error:', error);

      res.status(500).json({
        success: false,
        message: 'Unable to retrieve admin users',
      });
    }
  };
}
