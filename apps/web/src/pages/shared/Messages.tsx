import { useContext, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';

import { useNavigate, useSearchParams } from 'react-router-dom';

import {
  ArrowLeft,
  Check,
  CheckCheck,
  Copy,
  MessageCircle,
  Search,
  Send,
  UserRound,
  Wifi,
  WifiOff,
} from 'lucide-react';

import WorkerLayout from '../../layouts/WorkerLayout';
import RecruiterLayout from '../../layouts/RecruiterLayout';
import { useNotifications } from '../../hooks/useNotifications';

import { AuthContext } from '../../context/AuthContext';

import {
  getMyConversations,
  getMessageHistory,
  markMessagesAsRead,
  type Conversation,
  type ChatMessage,
} from '../../services/messageService';

const formatTime = (date?: string): string => {
  if (!date) return '';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return '';

  return parsed.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDate = (date?: string): string => {
  if (!date) return '';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return '';

  return parsed.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const normalizeSocketMessage = (value: unknown): ChatMessage => {
  if (value && typeof value === 'object' && 'props' in value) {
    return (value as { props: ChatMessage }).props;
  }

  return value as ChatMessage;
};

const Messages = () => {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  const user = auth?.user;
  const messageSocket = auth?.messageSocket;

  const [searchParams] = useSearchParams();
  const requestedConversationId = searchParams.get('conversationId');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [search, setSearch] = useState('');
  const [messageInput, setMessageInput] = useState('');

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const [error, setError] = useState('');
  const [socketConnected, setSocketConnected] = useState(Boolean(messageSocket?.connected));

  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const [copiedApplicationId, setCopiedApplicationId] = useState(false);

  const { markConversationAsRead, setActiveConversationId } = useNotifications();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const isWorker = user?.role === 'WORKER';

  const filteredConversations = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return conversations;

    return conversations.filter((conversation) => {
      const otherUserId = isWorker ? conversation.recruiterId : conversation.workerId;

      return (
        conversation.participantName.toLowerCase().includes(term) ||
        (conversation.participantCompany ?? '').toLowerCase().includes(term) ||
        otherUserId.toLowerCase().includes(term) ||
        conversation.jobTitle.toLowerCase().includes(term) ||
        conversation.jobId.toLowerCase().includes(term) ||
        conversation.applicationId.toLowerCase().includes(term) ||
        (conversation.lastMessage ?? '').toLowerCase().includes(term)
      );
    });
  }, [conversations, search, isWorker]);

  useEffect(() => {
    const conversationId = selectedConversation?.id ?? null;

    setActiveConversationId(conversationId);

    return () => {
      setActiveConversationId(null);
    };
  }, [selectedConversation?.id, setActiveConversationId]);

  useEffect(() => {
    let cancelled = false;

    const fetchConversations = async () => {
      try {
        const result = await getMyConversations();

        if (cancelled) return;

        setError('');
        setConversations(result);
      } catch (err) {
        if (cancelled) return;

        console.error('Failed to load conversations:', err);
        setError('Unable to load your conversations. Please try again.');
      } finally {
        if (!cancelled) {
          setLoadingConversations(false);
        }
      }
    };

    void fetchConversations();

    return () => {
      cancelled = true;
    };
  }, []);

  const openConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    setMobileChatOpen(true);
    setCopiedApplicationId(false);
  };

  const lastAppliedRequestedConversationId = useRef<string | null>(null);

  useEffect(() => {
    if (loadingConversations) return;

    if (!requestedConversationId) {
      lastAppliedRequestedConversationId.current = null;
      return;
    }

    if (lastAppliedRequestedConversationId.current === requestedConversationId) {
      return;
    }

    const conversation = conversations.find((item) => item.id === requestedConversationId);

    if (!conversation) return;

    lastAppliedRequestedConversationId.current = requestedConversationId;

    void Promise.resolve().then(() => {
      setSelectedConversation(conversation);
      setMobileChatOpen(true);
    });
  }, [conversations, loadingConversations, requestedConversationId]);

  useEffect(() => {
    if (!selectedConversation) return;

    let cancelled = false;
    const conversationId = selectedConversation.id;

    const fetchMessages = async () => {
      try {
        setLoadingMessages(true);
        setError('');

        if (messageSocket?.connected) {
          messageSocket.emit('conversation:join', conversationId);
        }

        const result = await getMessageHistory(conversationId, 50);

        if (cancelled) return;

        setMessages(result.messages);

        void Promise.all([
          markMessagesAsRead(conversationId),
          markConversationAsRead(conversationId),
        ]).catch((err) => {
          console.error('Unable to mark conversation as read:', err);
        });

        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === conversationId ? { ...conversation, unreadCount: 0 } : conversation
          )
        );
      } catch (err) {
        if (cancelled) return;

        console.error('Failed to load message history:', err);
        setError('Unable to load messages. Please try again.');
        setMessages([]);
      } finally {
        if (!cancelled) {
          setLoadingMessages(false);
        }
      }
    };

    void fetchMessages();

    return () => {
      cancelled = true;
    };
  }, [messageSocket, selectedConversation, markConversationAsRead]);

  useEffect(() => {
    if (!messageSocket) return;

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleNewMessage = (payload: { message: unknown }) => {
      const incoming = normalizeSocketMessage(payload.message);

      setConversations((current) => {
        const updated = current.map((conversation) =>
          conversation.id === incoming.conversationId
            ? {
                ...conversation,
                lastMessage: incoming.content,
                lastMessageAt: incoming.createdAt,
                unreadCount:
                  selectedConversation?.id === incoming.conversationId
                    ? 0
                    : (conversation.unreadCount ?? 0) + 1,
              }
            : conversation
        );

        return [...updated].sort(
          (a, b) =>
            new Date(b.lastMessageAt ?? b.updatedAt).getTime() -
            new Date(a.lastMessageAt ?? a.updatedAt).getTime()
        );
      });

      if (selectedConversation?.id === incoming.conversationId) {
        setMessages((current) => {
          if (current.some((item) => item.id === incoming.id)) {
            return current;
          }

          return [...current, incoming];
        });

        void Promise.all([
          markMessagesAsRead(incoming.conversationId),
          markConversationAsRead(incoming.conversationId),
        ]).catch(console.error);

        messageSocket.emit('message:read', {
          conversationId: incoming.conversationId,
        });
      }
    };

    messageSocket.on('connect', handleConnect);
    messageSocket.on('disconnect', handleDisconnect);
    messageSocket.on('message:new', handleNewMessage);

    return () => {
      messageSocket.off('connect', handleConnect);
      messageSocket.off('disconnect', handleDisconnect);
      messageSocket.off('message:new', handleNewMessage);
    };
  }, [messageSocket, selectedConversation, markConversationAsRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  }, [messages]);

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const content = messageInput.trim();

    if (!content || !selectedConversation || !messageSocket || !socketConnected || sending) {
      return;
    }

    if (selectedConversation.status !== 'ACTIVE') {
      setError('This conversation is closed.');
      return;
    }

    setSending(true);
    setError('');

    messageSocket.emit(
      'message:send',
      {
        conversationId: selectedConversation.id,
        content,
      },
      (result: unknown) => {
        const response = result as {
          success?: boolean;
          data?: unknown;
          message?: string;
        };

        setSending(false);

        if (!response?.success || !response.data) {
          setError(response?.message ?? 'Unable to send message.');
          return;
        }

        const sentMessage = normalizeSocketMessage(response.data);

        setMessages((current) => {
          if (current.some((item) => item.id === sentMessage.id)) {
            return current;
          }

          return [...current, sentMessage];
        });

        setMessageInput('');

        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === selectedConversation.id
              ? {
                  ...conversation,
                  lastMessage: sentMessage.content,
                  lastMessageAt: sentMessage.createdAt,
                }
              : conversation
          )
        );

        inputRef.current?.focus();
      }
    );
  };

  const handleViewApplicant = () => {
    if (!selectedConversation || isWorker) return;

    navigate(
      `/recruiter/applicants?workerId=${encodeURIComponent(
        selectedConversation.workerId
      )}&applicationId=${encodeURIComponent(selectedConversation.applicationId)}`
    );
  };

  const handleCopyApplicationId = async () => {
    if (!selectedConversation) return;

    try {
      await navigator.clipboard.writeText(selectedConversation.applicationId);

      setCopiedApplicationId(true);

      window.setTimeout(() => {
        setCopiedApplicationId(false);
      }, 2000);
    } catch (err) {
      console.error('Unable to copy application ID:', err);
      setError('Unable to copy application ID.');
    }
  };

  const otherParticipantRole = isWorker ? 'Recruiter' : 'Candidate';

  const layoutContent = (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="grid min-h-[650px] grid-cols-1 md:grid-cols-[320px_minmax(0,1fr)]">
        <aside
          className={`${
            mobileChatOpen ? 'hidden md:flex' : 'flex'
          } min-w-0 flex-col border-r border-slate-200`}
        >
          <div className="border-b border-slate-100 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Messages</h1>
                <p className="mt-1 text-sm text-slate-500">Your conversations</p>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <MessageCircle size={21} />
              </div>
            </div>

            <div className="relative mt-5">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, company or job..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingConversations ? (
              <div className="space-y-4 p-5">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex animate-pulse gap-3">
                    <div className="h-12 w-12 rounded-full bg-slate-100" />
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-3 w-2/3 rounded bg-slate-100" />
                      <div className="h-3 w-full rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <MessageCircle size={25} />
                </div>

                <h3 className="mt-4 font-semibold text-slate-800">
                  {search ? 'No matching conversations' : 'No conversations yet'}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {search
                    ? 'Try searching with another keyword.'
                    : 'Your conversations will appear here when messaging becomes available for your applications.'}
                </p>
              </div>
            ) : (
              filteredConversations.map((conversation) => {
                const active = selectedConversation?.id === conversation.id;

                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => openConversation(conversation)}
                    className={`flex w-full gap-3 border-b border-slate-100 px-4 py-4 text-left transition ${
                      active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700">
                      <UserRound size={21} />
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {conversation.participantName || otherParticipantRole}
                        </p>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-[11px] text-slate-400">
                            {formatTime(conversation.lastMessageAt ?? conversation.updatedAt)}
                          </span>

                          {(conversation.unreadCount ?? 0) > 0 && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white">
                              {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>

                      {isWorker && conversation.participantCompany && (
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {conversation.participantCompany}
                        </p>
                      )}

                      {!isWorker && (
                        <p className="mt-1 truncate text-xs text-slate-500">Candidate</p>
                      )}

                      <p className="mt-2 truncate text-xs font-semibold text-blue-700">
                        {conversation.jobTitle || 'Job unavailable'}
                      </p>

                      <p className="mt-1 truncate text-xs text-slate-500">
                        Application: {conversation.applicationId}
                      </p>

                      <p className="mt-2 truncate text-xs text-slate-500">
                        {conversation.lastMessage || 'Start your conversation'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-slate-100 px-5 py-3">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              {socketConnected ? (
                <>
                  <Wifi size={14} className="text-emerald-500" />
                  Connected
                </>
              ) : (
                <>
                  <WifiOff size={14} className="text-amber-500" />
                  Reconnecting...
                </>
              )}
            </div>
          </div>
        </aside>

        <section
          className={`${
            mobileChatOpen ? 'flex' : 'hidden md:flex'
          } min-w-0 flex-col bg-slate-50/60`}
        >
          {!selectedConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-600">
                <MessageCircle size={34} />
              </div>

              <h2 className="mt-6 text-xl font-bold text-slate-900">
                Your messages, all in one place
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Select a conversation to continue communicating with
                {isWorker ? ' recruiters.' : ' candidates.'}
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
                <button
                  type="button"
                  onClick={() => setMobileChatOpen(false)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={20} />
                </button>

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700">
                  <UserRound size={20} />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-bold text-slate-900">
                    {selectedConversation.participantName || otherParticipantRole}
                  </h2>

                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {isWorker
                      ? selectedConversation.participantCompany || 'Recruiter'
                      : 'Candidate'}
                  </p>

                  <p className="mt-1 truncate text-xs font-semibold text-blue-700">
                    {selectedConversation.jobTitle || 'Job unavailable'}
                  </p>
                </div>

                <div className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600 sm:flex">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      selectedConversation.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />

                  {selectedConversation.status === 'ACTIVE'
                    ? 'Active conversation'
                    : 'Closed conversation'}
                </div>

                {!isWorker && (
                  <button
                    type="button"
                    onClick={handleViewApplicant}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 sm:text-sm"
                  >
                    <UserRound size={16} />
                    <span>View Applicant</span>
                  </button>
                )}
              </div>

              <div className="border-b border-blue-100 bg-blue-50/70 px-5 py-3">
                <div className="flex flex-col gap-2 text-xs text-blue-800 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
                  <span>
                    <strong>Job:</strong> {selectedConversation.jobTitle || 'Job unavailable'}
                  </span>

                  <div className="flex min-w-0 items-center gap-2">
                    <span className="min-w-0 break-all">
                      <strong>Application ID:</strong> {selectedConversation.applicationId}
                    </span>

                    <button
                      type="button"
                      onClick={handleCopyApplicationId}
                      title="Copy application ID"
                      aria-label="Copy application ID"
                      className="shrink-0 rounded-md p-1.5 text-blue-700 transition hover:bg-blue-100"
                    >
                      <Copy size={14} />
                    </button>

                    {copiedApplicationId && (
                      <span className="shrink-0 font-medium text-emerald-700">Copied</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-6">
                {loadingMessages ? (
                  <div className="py-16 text-center text-sm text-slate-400">
                    Loading messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
                    <div className="rounded-2xl bg-white p-4 text-blue-500 shadow-sm">
                      <MessageCircle size={27} />
                    </div>

                    <h3 className="mt-4 font-semibold text-slate-800">Start the conversation</h3>

                    <p className="mt-1 text-sm text-slate-500">Send your first message below.</p>
                  </div>
                ) : (
                  <>
                    {messages.map((message, index) => {
                      const ownMessage = message.senderId === user?.id;

                      const showDate =
                        index === 0 ||
                        formatDate(messages[index - 1].createdAt) !== formatDate(message.createdAt);

                      return (
                        <div key={message.id}>
                          {showDate && (
                            <div className="my-5 text-center">
                              <span className="rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-slate-400 shadow-sm">
                                {formatDate(message.createdAt)}
                              </span>
                            </div>
                          )}

                          <div className={`flex ${ownMessage ? 'justify-end' : 'justify-start'}`}>
                            <div
                              className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[75%] ${
                                ownMessage
                                  ? 'rounded-br-md bg-blue-600 text-white'
                                  : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'
                              }`}
                            >
                              <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                {message.content}
                              </p>

                              <div
                                className={`mt-2 flex items-center justify-end gap-1.5 text-[10px] ${
                                  ownMessage ? 'text-blue-100' : 'text-slate-400'
                                }`}
                              >
                                {formatTime(message.createdAt)}

                                {ownMessage &&
                                  (message.status === 'READ' ? (
                                    <CheckCheck size={14} />
                                  ) : message.status === 'DELIVERED' ? (
                                    <CheckCheck size={14} />
                                  ) : (
                                    <Check size={14} />
                                  ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}

                <div ref={messagesEndRef} />
              </div>

              <div className="border-t border-slate-200 bg-white p-4 sm:px-6">
                {error && <p className="mb-3 text-xs text-red-600">{error}</p>}

                {selectedConversation.status === 'ACTIVE' ? (
                  <form onSubmit={sendMessage} className="flex items-end gap-3">
                    <textarea
                      ref={inputRef}
                      value={messageInput}
                      onChange={(event) => setMessageInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault();

                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                      placeholder="Write your message..."
                      rows={1}
                      maxLength={5000}
                      className="max-h-32 min-h-12 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                    />

                    <button
                      type="submit"
                      disabled={!messageInput.trim() || sending || !socketConnected}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                      aria-label="Send message"
                    >
                      <Send size={19} />
                    </button>
                  </form>
                ) : (
                  <div className="rounded-xl bg-slate-100 px-4 py-3 text-center text-sm text-slate-500">
                    This conversation is closed. New messages cannot be sent.
                  </div>
                )}

                <p className="mt-2 text-[10px] text-slate-400">
                  Press Enter to send · Shift + Enter for a new line
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );

  if (isWorker) {
    return (
      <WorkerLayout showSidebar>
        <div className="space-y-5">
          <div>
            <p className="text-sm font-medium text-blue-600">Communication</p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900">Messages</h1>

            <p className="mt-1 text-sm text-slate-500">
              Stay connected with recruiters throughout your job journey.
            </p>
          </div>

          {error && !selectedConversation && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {layoutContent}
        </div>
      </WorkerLayout>
    );
  }

  return (
    <RecruiterLayout showSidebar>
      <div className="space-y-5">
        <div>
          <p className="text-sm font-medium text-blue-600">Communication</p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">Messages</h1>

          <p className="mt-1 text-sm text-slate-500">
            Communicate with candidates and coordinate your hiring process.
          </p>
        </div>

        {error && !selectedConversation && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {layoutContent}
      </div>
    </RecruiterLayout>
  );
};

export default Messages;
