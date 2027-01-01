import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';
import type { RecordingStorage } from '../../domain/repositories/RecordingStorage.js';

export class CreateRecordingUploadSignature {
  constructor(
    private readonly sessionRepository: InterviewSessionRepository,
    private readonly recordingStorage: RecordingStorage
  ) {}

  async execute(input: {
    sessionId: string;
    workerId: string;
    recordingType: 'WEBCAM' | 'SCREEN';
  }) {
    const { sessionId, workerId, recordingType } = input;

    if (!sessionId?.trim()) {
      throw new Error('Interview session ID is required');
    }

    if (!workerId?.trim()) {
      throw new Error('Worker ID is required');
    }

    if (!['WEBCAM', 'SCREEN'].includes(recordingType)) {
      throw new Error('Invalid recording type');
    }

    const session = await this.sessionRepository.findById(sessionId);

    if (!session) {
      throw new Error('Interview session not found');
    }

    if (session.workerId !== workerId) {
      throw new Error('Access denied to this interview session');
    }

    if (!session.recordingConsent) {
      throw new Error('Recording consent is required');
    }

    if (session.status === 'SUBMITTED' || session.status === 'EVALUATED') {
      throw new Error('Cannot upload recordings after interview submission');
    }

    const existingRecording = session.recordings.find(
      (recording) => recording.type === recordingType
    );

    if (existingRecording?.status === 'UPLOADED') {
      throw new Error(`${recordingType} recording has already been uploaded`);
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = `job-portal/interviews/${sessionId}/${workerId}/${recordingType.toLowerCase()}`;

    const signature = this.recordingStorage.createUploadSignature({
      publicId,
      timestamp,
    });

    return {
      sessionId,
      recordingType,
      ...signature,
    };
  }
}
