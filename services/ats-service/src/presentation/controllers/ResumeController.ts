import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { UploadResume } from '../../application/use-cases/UploadResume.js';
import type { ResumeRepository } from '../../domain/repositories/ResumeRepository.js';

export class ResumeController {
  constructor(
    private readonly uploadResume: UploadResume,
    private readonly resumeRepository: ResumeRepository
  ) {}

  upload = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      if (!req.file) {
        res.status(400).json({
          success: false,
          message: 'Please upload a resume',
        });
        return;
      }

      const resume = await this.uploadResume.execute({
        userId: user.userId,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        buffer: req.file.buffer,
      });

      res.status(201).json({
        success: true,
        message: 'Resume uploaded and analyzed successfully',
        data: {
          id: resume.id,
          originalName: resume.originalName,
          mimeType: resume.mimeType,
          size: resume.size,
          fileUrl: resume.fileUrl,
          createdAt: resume.createdAt,
          analysis: resume.analysis,
          atsScore: resume.atsScore,
        },
      });
    } catch (error) {
      console.error('ATS resume upload error:', error);

      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Resume upload failed',
      });
    }
  };

  getMyResumes = async (_req: Request, res: Response): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };

      const resumes = await this.resumeRepository.findByUserId(user.userId);

      res.status(200).json({
        success: true,
        data: resumes.map((resume) => ({
          id: resume.id,
          originalName: resume.originalName,
          mimeType: resume.mimeType,
          size: resume.size,
          fileUrl: resume.fileUrl,
          createdAt: resume.createdAt,
          analysis: resume.analysis,
          atsScore: resume.atsScore,
        })),
      });
    } catch (error) {
      console.error('ATS resume history error:', error);

      res.status(500).json({
        success: false,
        message: 'Unable to fetch resumes',
      });
    }
  };

  getResumeById = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };
      const id = req.params.id;

      if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
        res.status(400).json({
          success: false,
          message: 'Invalid resume ID',
        });
        return;
      }

      const resume = await this.resumeRepository.findById(id, user.userId);

      if (!resume) {
        res.status(404).json({
          success: false,
          message: 'Resume not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          id: resume.id,
          originalName: resume.originalName,
          mimeType: resume.mimeType,
          size: resume.size,
          fileUrl: resume.fileUrl,
          extractedText: resume.extractedText,
          createdAt: resume.createdAt,
          analysis: resume.analysis,
          atsScore: resume.atsScore,
        },
      });
    } catch (error) {
      console.error('ATS resume retrieval error:', error);

      res.status(500).json({
        success: false,
        message: 'Unable to fetch resume',
      });
    }
  };

  getResumeForRecruiter = async (req: Request, res: Response): Promise<void> => {
    try {
      const recruiter = res.locals.user as { userId: string; role: string } | undefined;

      if (!recruiter || recruiter.role !== 'RECRUITER') {
        res.status(403).json({
          success: false,
          message: 'Recruiter access required',
        });
        return;
      }

      const applicationId = req.params.applicationId;
      const resumeId = req.params.resumeId;

      if (
        typeof applicationId !== 'string' ||
        typeof resumeId !== 'string' ||
        !mongoose.isValidObjectId(resumeId)
      ) {
        res.status(400).json({
          success: false,
          message: 'Invalid application ID or resume ID',
        });
        return;
      }

      const applicationServiceUrl = process.env.APPLICATION_SERVICE_URL ?? 'http://localhost:4030';

      const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

      if (!internalSecret) {
        throw new Error('INTERNAL_SERVICE_SECRET is not configured');
      }

      const verificationResponse = await fetch(
        `${applicationServiceUrl.replace(/\/$/, '')}/internal/applications/${encodeURIComponent(applicationId)}/ats-access`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-internal-service-secret': internalSecret,
          },
          body: JSON.stringify({
            recruiterId: recruiter.userId,
            atsResumeId: resumeId,
          }),
          signal: AbortSignal.timeout(5000),
        }
      );

      if (verificationResponse.status === 404) {
        res.status(404).json({
          success: false,
          message: 'Application or ATS resume access not found',
        });
        return;
      }

      if (!verificationResponse.ok) {
        res.status(503).json({
          success: false,
          message: 'Unable to verify recruiter access',
        });
        return;
      }

      const verification = (await verificationResponse.json()) as {
        success: boolean;
        data?: {
          authorized: boolean;
          workerId: string;
        };
      };

      if (!verification.success || !verification.data?.authorized || !verification.data.workerId) {
        res.status(403).json({
          success: false,
          message: 'You are not authorized to view this resume',
        });
        return;
      }

      const resume = await this.resumeRepository.findById(resumeId, verification.data.workerId);

      if (!resume) {
        res.status(404).json({
          success: false,
          message: 'Resume not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          id: resume.id,
          originalName: resume.originalName,
          mimeType: resume.mimeType,
          size: resume.size,
          fileUrl: resume.fileUrl,
          createdAt: resume.createdAt,
        },
      });
    } catch (error) {
      console.error('Recruiter ATS access error:', error);

      res.status(503).json({
        success: false,
        message: 'Unable to retrieve applicant resume',
      });
    }
  };
}
