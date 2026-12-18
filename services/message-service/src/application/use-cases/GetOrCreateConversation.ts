import type { ConversationRepository } from '../../domain/repositories/ConversationRepository.js';
import type { ApplicationAccess } from '../../infrastructure/clients/HttpApplicationServiceClient.js';
import type { HttpApplicationServiceClient } from '../../infrastructure/clients/HttpApplicationServiceClient.js';

import { Conversation } from '../../domain/entities/Conversation.js';
import { MessageError } from '../errors/MessageError.js';

interface GetOrCreateConversationInput {
  applicationId: string;
  userId: string;
}

export class GetOrCreateConversation {
  constructor(
    private readonly conversationRepository: ConversationRepository,
    private readonly applicationServiceClient: HttpApplicationServiceClient
  ) {}

  async execute(input: GetOrCreateConversationInput): Promise<Conversation> {
    const { applicationId, userId } = input;

    if (!applicationId?.trim() || !userId?.trim()) {
      throw new MessageError('Application ID and user ID are required', 400);
    }

    let application: ApplicationAccess | null;

    try {
      application = await this.applicationServiceClient.verifyApplicationAccess(
        applicationId,
        userId
      );
    } catch {
      throw new MessageError('Unable to verify application access. Please try again.', 503);
    }

    if (!application) {
      throw new MessageError('You are not authorized to access this application conversation', 403);
    }

    const existingConversation = await this.conversationRepository.findByParticipants(
      application.workerId,
      application.recruiterId
    );

    if (existingConversation) {
      return existingConversation;
    }

    const conversation = Conversation.create({
      applicationId: application.applicationId,
      jobId: application.jobId,
      workerId: application.workerId,
      recruiterId: application.recruiterId,
    });

    return this.conversationRepository.create(conversation);
  }
}
