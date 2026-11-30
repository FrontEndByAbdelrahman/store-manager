import { displayValue, shortId } from '../lib/format'

export default function Toast({ toast, onView, onClose }) {
  if (!toast) return null
  const order = toast.order

  return (
    <div className="toast" role="status">
      <div className="toast-icon">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      </div>
      <div className="toast-body">
        <strong>طلب جديد</strong>
        <p>
          {displayValue(order?.['full-name'])} — #{shortId(order?.id)}
        </p>
      </div>
      {order && (
        <button type="button" className="toast-view" onClick={() => onView(order)}>
          عرض
        </button>
      )}
      <button type="button" className="toast-close" onClick={onClose} aria-label="إغلاق الإشعار">
        ×
      </button>
    </div>
  )
}
