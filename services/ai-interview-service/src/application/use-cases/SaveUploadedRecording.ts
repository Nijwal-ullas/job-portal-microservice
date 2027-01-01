import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';
import type { RecordingStorage } from '../../domain/repositories/RecordingStorage.js';
import type { InterviewRecordingType } from '../../domain/entities/InterviewSession.js';

export class SaveUploadedRecording {
  constructor(
    private readonly sessionRepository: InterviewSessionRepository,
    private readonly recordingStorage: RecordingStorage
  ) {}

  async execute(input: {
    sessionId: string;
    workerId: string;
    recordingType: InterviewRecordingType;
    publicId: string;
  }) {
    const { sessionId, workerId, recordingType, publicId } = input;

    if (!sessionId?.trim() || !workerId?.trim() || !publicId?.trim()) {
      throw new Error('Session ID, worker ID and public ID are required');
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
      throw new Error('Cannot save recordings after interview submission');
    }

    const expectedPublicId = `interviews/${sessionId}/${workerId}/${recordingType.toLowerCase()}`;

    if (publicId !== expectedPublicId) {
      throw new Error('Invalid recording public ID');
    }

    const asset = await this.recordingStorage.verifyUploadedAsset(publicId);

    session.saveRecording({
      type: recordingType,
      status: 'UPLOADED',
      assetId: asset.assetId,
      publicId: asset.publicId,
      resourceType: 'video',
      deliveryType: 'authenticated',
      duration: asset.duration,
      bytes: asset.bytes,
      format: asset.format,
      uploadedAt: new Date(),
    });

    const updatedSession = await this.sessionRepository.update(session);

    return {
      sessionId: updatedSession.id,
      recordingType,
      status: 'UPLOADED',
    };
  }
}
