import { useState } from 'react'
import { shortId, timeAgo } from '../lib/format'

export default function NotificationBell({
  notifications,
  unreadCount,
  onOpenOrder,
  onMarkRead,
  onMarkAllRead,
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="notif">
      {open && <div className="notif-overlay" onClick={() => setOpen(false)} />}
      <button
        type="button"
        className="icon-btn notif-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label="الإشعارات"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-panel-header">
            <span className="notif-panel-title">الإشعارات</span>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-mark-all"
                onClick={onMarkAllRead}
              >
                تحديد الكل كمقروء
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="notif-empty">لا توجد إشعارات بعد</div>
          ) : (
            <div className="notif-list">
              {notifications.map((n) => (
                <button
                  key={n.key}
                  type="button"
                  className={`notif-item ${n.read ? 'read' : ''}`}
                  onClick={() => {
                    onMarkRead(n.key)
                    onOpenOrder(n.order)
                    setOpen(false)
                  }}
                >
                  <span className={`notif-dot ${n.read ? 'read' : ''}`} />
                  <span className="notif-item-body">
                    <strong>طلب جديد</strong>
                    <span className="notif-item-text">
                      {n.order?.['full-name'] ?? 'عميل'} — #{shortId(n.order?.id)}
                    </span>
                    <span className="notif-item-time">{timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
