import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';
import type { RecordingStorage } from '../../domain/repositories/RecordingStorage.js';
import type { InterviewRecordingType } from '../../domain/entities/InterviewSession.js';

export class CreateRecruiterRecordingPlaybackUrl {
  constructor(
    private readonly sessionRepository: InterviewSessionRepository,
    private readonly recordingStorage: RecordingStorage
  ) {}

  async execute(input: {
    sessionId: string;
    recruiterId: string;
    recordingType: InterviewRecordingType;
  }): Promise<{
    recordingType: InterviewRecordingType;
    playbackUrl: string;
    expiresAt: number;
  }> {
    if (!input.sessionId.trim() || !input.recruiterId.trim()) {
      throw new Error('Session ID and recruiter ID are required');
    }

    if (!['WEBCAM', 'SCREEN'].includes(input.recordingType)) {
      throw new Error('Invalid recording type');
    }

    const session = await this.sessionRepository.findById(input.sessionId);

    if (!session) {
      throw new Error('Interview session not found');
    }

    if (session.recruiterId !== input.recruiterId) {
      throw new Error('Access denied to this interview recording');
    }

    const recording = session.recordings.find((item) => item.type === input.recordingType);

    if (!recording || recording.status !== 'UPLOADED' || !recording.publicId || !recording.format) {
      throw new Error('Uploaded interview recording not found');
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 5 * 60;

    const playbackUrl = this.recordingStorage.createPlaybackUrl({
      publicId: recording.publicId,
      format: recording.format,
      expiresAt,
    });

    return {
      recordingType: input.recordingType,
      playbackUrl,
      expiresAt,
    };
  }
}
