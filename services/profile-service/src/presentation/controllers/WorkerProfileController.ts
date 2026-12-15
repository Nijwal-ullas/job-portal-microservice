import type { Request, Response } from 'express';

import { CreateWorkerProfile } from '../../application/use-cases/CreateWorkerProfile.js';
import { GetWorkerProfile } from '../../application/use-cases/GetWorkerProfile.js';
import { UpdateWorkerProfile } from '../../application/use-cases/UpdateWorkerProfile.js';
import type { WorkerProfile } from '../../domain/entities/WorkerProfile.js';
import type { UploadWorkerResume } from '../../application/use-cases/UploadWorkerResume.js';

export class WorkerProfileController {
  constructor(
    private readonly createWorkerProfile: CreateWorkerProfile,
    private readonly getWorkerProfile: GetWorkerProfile,
    private readonly updateWorkerProfile: UpdateWorkerProfile,
    private readonly uploadWorkerResume: UploadWorkerResume
  ) {}

  private toResponse(profile: WorkerProfile) {
    return {
      id: profile.id,
      userId: profile.userId,
      professionalTitle: profile.professionalTitle,
      skills: profile.skills,
      experience: profile.experience,
      education: profile.education,
      location: profile.location,
      bio: profile.bio,
      resumeUrl: profile.resumeUrl,
      atsResumeId: profile.atsResumeId,
    };
  }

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
        data: this.toResponse(profile),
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
        data: this.toResponse(profile),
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
        data: this.toResponse(profile),
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };

  uploadResume = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = res.locals.user.userId;

      if (!req.file) {
        res.status(400).json({
          success: false,
          message: 'Please select a PDF resume',
        });
        return;
      }

      const fileSignature = req.file.buffer.subarray(0, 5).toString('ascii');

      if (fileSignature !== '%PDF-') {
        res.status(400).json({
          success: false,
          message: 'Invalid PDF file',
        });
        return;
      }

      const atsResumeId = req.body.atsResumeId;

      if (typeof atsResumeId !== 'string' || !atsResumeId.trim()) {
        res.status(400).json({
          success: false,
          message: 'ATS resume ID is required',
        });
        return;
      }

      const profile = await this.uploadWorkerResume.execute({
        userId,
        fileBuffer: req.file.buffer,
        atsResumeId,
      });

      res.status(200).json({
        success: true,
        message: 'Resume uploaded successfully',
        data: this.toResponse(profile),
      });
    } catch (error) {
      console.error('Resume upload controller error:', error);

      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Resume upload failed',
      });
    }
  };

  getByUserId = async (req: Request, res: Response): Promise<void> => {
    try {
      const recruiter = res.locals.user as { userId: string; role: string } | undefined;

      if (!recruiter || recruiter.role !== 'RECRUITER') {
        res.status(403).json({
          success: false,
          message: 'Recruiter access required',
        });
        return;
      }

      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;

      if (!userId) {
        res.status(400).json({
          success: false,
          message: 'Worker user ID is required',
        });
        return;
      }

      const applicationServiceUrl = process.env.APPLICATION_SERVICE_URL ?? 'http://localhost:4030';

      const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

      if (!internalSecret) {
        throw new Error('INTERNAL_SERVICE_SECRET is not configured');
      }

      const response = await fetch(
        `${applicationServiceUrl.replace(/\/$/, '')}/internal/recruiters/${encodeURIComponent(recruiter.userId)}/workers/${encodeURIComponent(userId)}/access`,
        {
          method: 'GET',
          headers: {
            'x-internal-service-secret': internalSecret,
          },
          signal: AbortSignal.timeout(5000),
        }
      );

      if (response.status === 404) {
        res.status(403).json({
          success: false,
          message: 'You are not authorized to view this worker profile',
        });
        return;
      }

      if (!response.ok) {
        res.status(503).json({
          success: false,
          message: 'Unable to verify applicant access',
        });
        return;
      }

      const verification = (await response.json()) as {
        success: boolean;
        data?: { authorized: boolean };
      };

      if (!verification.success || !verification.data?.authorized) {
        res.status(403).json({
          success: false,
          message: 'You are not authorized to view this worker profile',
        });
        return;
      }

      const profile = await this.getWorkerProfile.execute(userId);

      res.status(200).json({
        success: true,
        data: this.toResponse(profile),
      });
    } catch (error) {
      console.error('Recruiter worker profile access error:', error);

      res.status(503).json({
        success: false,
        message: 'Unable to retrieve worker profile',
      });
    }
  };
}
