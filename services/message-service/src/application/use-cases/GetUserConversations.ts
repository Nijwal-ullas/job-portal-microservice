import type { ConversationRepository } from '../../domain/repositories/ConversationRepository.js';
import type { Conversation } from '../../domain/entities/Conversation.js';
import type { HttpAuthServiceClient } from '../../infrastructure/clients/HttpAuthServiceClient.js';
import type { HttpProfileServiceClient } from '../../infrastructure/clients/HttpProfileServiceClient.js';

import { MessageError } from '../errors/MessageError.js';

interface ConversationWithParticipant extends Conversation {
  participantName: string;
  participantCompany?: string;
}

interface GetUserConversationsInput {
  userId: string;
  role: 'WORKER' | 'RECRUITER';
}

export class GetUserConversations {
  constructor(
    private readonly conversationRepository: ConversationRepository,
    private readonly authServiceClient: HttpAuthServiceClient,
    private readonly profileServiceClient: HttpProfileServiceClient
  ) {}

  async execute(input: GetUserConversationsInput): Promise<ConversationWithParticipant[]> {
    const { userId, role } = input;

    if (!userId?.trim()) {
      throw new MessageError('User ID is required', 400);
    }

    const conversations = await this.conversationRepository.findByParticipantId(userId);

    return Promise.all(
      conversations.map(async (conversation) => {
        if (role === 'WORKER') {
          const recruiter = await this.profileServiceClient.getRecruiterByUserId(
            conversation.recruiterId
          );

          return Object.assign(conversation, {
            participantName: recruiter?.recruiterName ?? 'Recruiter',
            participantCompany: recruiter?.companyName,
          });
        }

        const worker = await this.authServiceClient.getUserById(conversation.workerId);

        return Object.assign(conversation, {
          participantName: worker?.name ?? 'Worker',
        });
      })
    );
  }
}
