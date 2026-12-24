import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  X,
  BriefcaseBusiness,
  MessageCircle,
  ShieldCheck,
  FileText,
} from 'lucide-react';

import { useNotifications } from '../../hooks/useNotifications';
import { useAuth } from '../../hooks/useAuth';
import type { Notification } from '../../services/notificationService';

const getNotificationIcon = (type: Notification['type']) => {
  switch (type) {
    case 'MESSAGE_RECEIVED':
      return MessageCircle;

    case 'APPLICATION_SUBMITTED':
    case 'NEW_APPLICATION':
    case 'APPLICATION_STATUS_CHANGED':
      return BriefcaseBusiness;

    case 'RECRUITER_APPROVAL_REQUESTED':
    case 'RECRUITER_APPROVED':
    case 'RECRUITER_REJECTED':
      return ShieldCheck;

    default:
      return FileText;
  }
};

const getNotificationPath = (notification: Notification, role: string) => {
  switch (notification.type) {
    case 'APPLICATION_SUBMITTED':
    case 'APPLICATION_STATUS_CHANGED':
      return '/worker/applications';

    case 'NEW_APPLICATION':
      return '/recruiter/applicants';

    case 'MESSAGE_RECEIVED':
      return role === 'WORKER' ? '/worker/messages' : '/recruiter/messages';

    case 'RECRUITER_APPROVAL_REQUESTED':
      return '/admin/recruiters';

    case 'RECRUITER_APPROVED':
    case 'RECRUITER_REJECTED':
      return '/recruiter/profile';

    default:
      return role === 'ADMIN'
        ? '/admin/dashboard'
        : role === 'RECRUITER'
          ? '/recruiter/dashboard'
          : '/worker/dashboard';
  }
};

const formatNotificationDate = (date: string) => {
  const notificationDate = new Date(date);

  if (Number.isNaN(notificationDate.getTime())) {
    return '';
  }

  return notificationDate.toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const NotificationBell = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    notifications,
    unreadCount,
    total,
    loadMore,
    markAsRead,
    markAllAsRead,
    removeNotification,
  } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);

  const handleNotificationClick = async (notification: Notification) => {
    try {
      if (!notification.isRead) {
        await markAsRead(notification.id);
      }

      setIsOpen(false);

      const destination = getNotificationPath(notification, user?.role || 'WORKER');

      navigate(destination);
    } catch (error) {
      console.error('Unable to open notification:', error);
    }
  };

  const handleDelete = async (event: React.MouseEvent<HTMLButtonElement>, id: string) => {
    event.stopPropagation();

    try {
      await removeNotification(id);
    } catch (error) {
      console.error('Unable to delete notification:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
    } catch (error) {
      console.error('Unable to mark notifications as read:', error);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />

          <div className="absolute right-0 z-50 mt-3 w-[360px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[400px]">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Notifications</h3>

                <p className="mt-0.5 text-xs text-slate-500">{unreadCount} unread notifications</p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close notifications"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            {unreadCount > 0 && (
              <div className="flex justify-end border-b border-slate-100 px-4 py-2">
                <button
                  type="button"
                  onClick={() => void handleMarkAllAsRead()}
                  className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  <CheckCheck size={15} />
                  Mark all as read
                </button>
              </div>
            )}

            <div className="max-h-[420px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <div className="mb-3 rounded-full bg-slate-100 p-4">
                    <Bell size={24} className="text-slate-400" />
                  </div>

                  <p className="text-sm font-semibold text-slate-700">No notifications yet</p>

                  <p className="mt-1 text-xs text-slate-500">
                    We'll notify you when something important happens.
                  </p>
                </div>
              ) : (
                notifications.map((notification) => {
                  const Icon = getNotificationIcon(notification.type);

                  return (
                    <div
                      key={notification.id}
                      className={`group flex gap-3 border-b border-slate-100 px-4 py-4 transition hover:bg-slate-50 ${
                        !notification.isRead ? 'bg-blue-50/50' : 'bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void handleNotificationClick(notification)}
                        className="flex min-w-0 flex-1 gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                          <Icon size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-800">
                              {notification.title}
                            </p>

                            {!notification.isRead && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                            )}
                          </div>

                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">
                            {notification.message}
                          </p>

                          <p className="mt-2 text-[10px] text-slate-400">
                            {formatNotificationDate(notification.createdAt)}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 flex-col gap-1">
                        {!notification.isRead && (
                          <button
                            type="button"
                            title="Mark as read"
                            aria-label="Mark notification as read"
                            onClick={() => void markAsRead(notification.id)}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-blue-100 hover:text-blue-600"
                          >
                            <Check size={15} />
                          </button>
                        )}

                        <button
                          type="button"
                          title="Delete notification"
                          aria-label="Delete notification"
                          onClick={(event) => void handleDelete(event, notification.id)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {notifications.length < total && (
              <div className="border-t border-slate-100 p-3 text-center">
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  Load more notifications
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationBell;
