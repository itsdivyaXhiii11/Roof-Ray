import { useState, useEffect } from 'react';
import { getNotificationsByUser, markNotificationRead, markAllRead } from '../utils/store';
import type { User, Notification } from '../data/sampleData';

interface Props { user: User }

const typeIcons: Record<string, string> = {
  request: '📋',
  offer: '🤝',
  accept: '✅',
  reject: '❌',
  transaction: '💳',
  credit: '🪙',
  system: '🔔',
};

export default function NotificationsPage({ user }: Props) {
  const [notifications, setNotifications] = useState(getNotificationsByUser(user.id));

  useEffect(() => {
    setNotifications(getNotificationsByUser(user.id));
  }, [user.id]);

  const handleMarkRead = (id: string) => {
    markNotificationRead(id);
    setNotifications(getNotificationsByUser(user.id));
  };

  const handleMarkAllRead = () => {
    markAllRead(user.id);
    setNotifications(getNotificationsByUser(user.id));
  };

  const unread = notifications.filter(n => !n.read).length;

  return (
    <div className="ss-page">
      <div className="ss-page-header">
        <h1>🔔 Notifications</h1>
        <p>Stay updated on energy requests, offers, and transactions.</p>
      </div>

      {unread > 0 && (
        <button className="ss-btn ss-btn-sm ss-btn-outline ss-mb" onClick={handleMarkAllRead}>
          Mark All as Read ({unread})
        </button>
      )}

      {notifications.length === 0 ? (
        <div className="ss-empty"><p>No notifications yet.</p></div>
      ) : (
        <div className="ss-notification-list">
          {notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map(n => (
            <div
              key={n.id}
              className={`ss-notification-item ${!n.read ? 'unread' : ''}`}
              onClick={() => handleMarkRead(n.id)}
            >
              <div className="ss-notif-icon">{typeIcons[n.type] || '🔔'}</div>
              <div className="ss-notif-content">
                <strong>{n.title}</strong>
                <p>{n.message}</p>
                <small>{getTimeAgo(n.createdAt)}</small>
              </div>
              {!n.read && <div className="ss-notif-dot" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getTimeAgo(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}