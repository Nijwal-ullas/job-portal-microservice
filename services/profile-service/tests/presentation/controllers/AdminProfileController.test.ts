import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';

import { AdminProfileController } from '../../../src/presentation/controllers/AdminProfileController.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';

import type { GetAllRecruiterProfiles } from '../../../src/application/use-cases/GetAllRecruiterProfiles.js';
import type { UpdateRecruiterApprovalStatus } from '../../../src/application/use-cases/UpdateRecruiterApprovalStatus.js';
import type { GetWorkerProfile } from '../../../src/application/use-cases/GetWorkerProfile.js';
import type { GetRecruiterVerificationDetails } from '../../../src/application/use-cases/GetRecruiterVerificationDetails.js';
import type { GetRecruiterVerificationDocumentUrl } from '../../../src/application/use-cases/GetRecruiterVerificationDocumentUrl.js';

describe('AdminProfileController', () => {
  let controller: AdminProfileController;

  let updateApproval: {
    execute: ReturnType<typeof vi.fn>;
  };

  const approvedProfile = RecruiterProfile.create({
    id: 'profile-1',
    userId: 'recruiter-1',
    companyName: 'Tech Solutions',
    recruiterName: 'John',
    companyEmail: 'john@techsolutions.com',
    phone: '9876543210',
    industry: 'IT',
    description: 'Technology company',
    location: 'Kerala',
    approvalStatus: 'APPROVED',
    approvalReviewHistory: [
      {
        reviewedBy: 'admin-1',
        previousStatus: 'PENDING',
        newStatus: 'APPROVED',
        reason: 'Documents verified',
        reviewedAt: new Date(),
      },
    ],
  });

  beforeEach(() => {
    updateApproval = {
      execute: vi.fn(),
    };

    controller = new AdminProfileController(
      {} as GetAllRecruiterProfiles,
      updateApproval as unknown as UpdateRecruiterApprovalStatus,
      {} as GetWorkerProfile,
      {} as GetRecruiterVerificationDetails,
      {} as GetRecruiterVerificationDocumentUrl
    );
  });

  it('should pass the authenticated admin ID to the approval use case', async () => {
    updateApproval.execute.mockResolvedValue(approvedProfile);

    const req = {
      params: { id: 'profile-1' },
      body: {
        approvalStatus: 'APPROVED',
        reason: 'Documents verified',
      },
    } as unknown as Request;

    const res = {
      locals: {
        user: {
          userId: 'admin-1',
          role: 'ADMIN',
        },
      },
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    await controller.updateRecruiterApproval(req, res);

    expect(updateApproval.execute).toHaveBeenCalledWith({
      profileId: 'profile-1',
      approvalStatus: 'APPROVED',
      reviewedBy: 'admin-1',
      reason: 'Documents verified',
    });

    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('should reject approval when authenticated admin ID is missing', async () => {
    const req = {
      params: { id: 'profile-1' },
      body: {
        approvalStatus: 'APPROVED',
      },
    } as unknown as Request;

    const res = {
      locals: {},
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    await controller.updateRecruiterApproval(req, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(updateApproval.execute).not.toHaveBeenCalled();
  });
});
