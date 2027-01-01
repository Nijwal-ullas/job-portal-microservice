import api from './api';

export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ';

export interface Conversation {
  id: string;
  applicationId: string;
  jobId: string;
  jobTitle: string;
  workerId: string;
  recruiterId: string;
  participantName: string;
  participantCompany?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  status: 'ACTIVE' | 'CLOSED';
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  applicationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  status: MessageStatus;
  createdAt: string;
  updatedAt: string;
  readAt?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface MessageHistoryResponse {
  messages: unknown[];
  hasMore: boolean;
}

const unwrapEntity = <T>(item: unknown): T => {
  if (item && typeof item === 'object' && 'props' in item) {
    return (item as { props: T }).props;
  }

  return item as T;
};

export const getMyConversations = async (): Promise<Conversation[]> => {
  const response = await api.get<ApiResponse<unknown[]>>('/messages/conversations');

  return (response.data.data ?? []).map((item) => {
    const conversation = unwrapEntity<Conversation>(item);

    const extra =
      item && typeof item === 'object'
        ? (item as {
            participantName?: string;
            participantCompany?: string;
            jobTitle?: string;
            unreadCount?: number;
          })
        : {};

    return {
      ...conversation,
      participantName: extra.participantName ?? 'Unknown',
      participantCompany: extra.participantCompany,
      jobTitle: extra.jobTitle ?? conversation.jobTitle ?? 'Job unavailable',
      unreadCount: extra.unreadCount ?? conversation.unreadCount ?? 0,
    };
  });
};

export const getOrCreateConversation = async (applicationId: string): Promise<Conversation> => {
  const response = await api.post<ApiResponse<unknown>>(
    `/messages/conversations/application/${applicationId}`
  );

  return unwrapEntity<Conversation>(response.data.data);
};

export const getMessageHistory = async (
  conversationId: string,
  limit = 30,
  before?: string
): Promise<{ messages: ChatMessage[]; hasMore: boolean }> => {
  const response = await api.get<ApiResponse<MessageHistoryResponse>>(
    `/messages/conversations/${conversationId}/messages`,
    {
      params: { limit, before },
    }
  );

  return {
    messages: (response.data.data.messages ?? []).map((item) => unwrapEntity<ChatMessage>(item)),
    hasMore: response.data.data.hasMore,
  };
};

export const sendMessageRest = async (
  conversationId: string,
  content: string
): Promise<ChatMessage> => {
  const response = await api.post<ApiResponse<unknown>>(
    `/messages/conversations/${conversationId}/messages`,
    { content }
  );

  return unwrapEntity<ChatMessage>(response.data.data);
};

export const markMessagesAsRead = async (conversationId: string): Promise<void> => {
  await api.patch(`/messages/conversations/${conversationId}/read`);
};
