import type { ConversationRepository } from '../../domain/repositories/ConversationRepository.js';
import type { Conversation } from '../../domain/entities/Conversation.js';
import type { AuthUserDirectory } from '../../application/interfaces/AuthUserDirectory.js';
import type { RecruiterProfileReader } from '../../application/interfaces/RecruiterProfileReader.js';
import type { JobDetailsReader } from '../../application/interfaces/JobDetailsReader.js';
import type { MessageRepository } from '../../domain/repositories/MessageRepository.js';

import { MessageError } from '../errors/MessageError.js';

interface ConversationWithParticipant extends Conversation {
  participantName: string;
  participantCompany?: string;
  jobTitle: string;
  unreadCount: number;
}

interface GetUserConversationsInput {
  userId: string;
  role: 'WORKER' | 'RECRUITER';
}

export class GetUserConversations {
  constructor(
    private readonly conversationRepository: ConversationRepository,
    private readonly authServiceClient: AuthUserDirectory,
    private readonly profileServiceClient: RecruiterProfileReader,
    private readonly jobServiceClient: JobDetailsReader,
    private readonly messageRepository: MessageRepository
  ) {}

  async execute(input: GetUserConversationsInput): Promise<ConversationWithParticipant[]> {
    const { userId, role } = input;

    if (!userId?.trim()) {
      throw new MessageError('User ID is required', 400);
    }

    const conversations = await this.conversationRepository.findByParticipantId(userId);

    const conversationsWithUnreadCounts = await Promise.all(
      conversations.map(async (conversation) => ({
        conversation,
        unreadCount: await this.messageRepository.countUnreadByConversation(
          conversation.id,
          userId
        ),
      }))
    );

    return Promise.all(
      conversationsWithUnreadCounts.map(async ({ conversation, unreadCount }) => {
        if (role === 'WORKER') {
          const [recruiter, job] = await Promise.all([
            this.profileServiceClient.getRecruiterByUserId(conversation.recruiterId),
            this.jobServiceClient.getJobById(conversation.jobId),
          ]);

          return Object.assign(conversation, {
            participantName: recruiter?.recruiterName ?? 'Recruiter',
            participantCompany: recruiter?.companyName,
            jobTitle: job?.jobTitle ?? 'Job unavailable',
            unreadCount,
          });
        }

        const [worker, job] = await Promise.all([
          this.authServiceClient.getUserById(conversation.workerId),
          this.jobServiceClient.getJobById(conversation.jobId),
        ]);

        return Object.assign(conversation, {
          participantName: worker?.name ?? 'Worker',
          jobTitle: job?.jobTitle ?? 'Job unavailable',
          unreadCount,
        });
      })
    );
  }
}
