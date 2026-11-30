import { useEffect, useState } from 'react'
import { displayValue, formatDate, shortId, statusLabel } from '../lib/format'
import { formatMoney, itemTotal, parseOrderInfo } from '../lib/orderInfo'

export default function OrderDetailsModal({ order, onClose, onToggleStatus }) {
  const [toggling, setToggling] = useState(false)
  const isCompleted = order.status === 'completed'
  const orderInfo = parseOrderInfo(order['order-info'])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handleToggle = async () => {
    setToggling(true)
    try {
      await onToggleStatus(order)
    } finally {
      setToggling(false)
    }
  }

  const fields = [
    { label: 'رقم الطلب', value: shortId(order.id), ltr: true },
    { label: 'معرف الطلب الكامل', value: order.id, ltr: true, small: true },
    { label: 'اسم العميل', value: displayValue(order['full-name']) },
    { label: 'رقم الهاتف', value: displayValue(order.phone), ltr: true },
    { label: 'البريد الإلكتروني', value: displayValue(order.email), ltr: true },
    { label: 'عنوان العميل', value: displayValue(order['user-address']) },
    { label: 'إجمالي السعر', value: displayValue(order['total-price']), ltr: true },
    { label: 'تاريخ الطلب', value: formatDate(order.created_at) },
  ]

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2 className="modal-title">تفاصيل الطلب</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <div className="details-grid">
            {fields.map((field) => (
              <div key={field.label} className="detail-item">
                <span className="detail-label">{field.label}</span>
                <span className={`detail-value ${field.ltr ? 'ltr' : ''} ${field.small ? 'detail-small' : ''}`}>
                  {field.value}
                </span>
              </div>
            ))}
            <div className="detail-item">
              <span className="detail-label">الحالة</span>
              <span>
                <span className={`badge badge-${isCompleted ? 'success' : 'warning'}`}>
                  {statusLabel(order.status)}
                </span>
              </span>
            </div>
          </div>

          {orderInfo ? (
            <div className="detail-item detail-full">
              <span className="detail-label">تفاصيل الطلب</span>
              <div className="order-info-box">
                <ul className="order-items">
                  {orderInfo.items.map((item, index) => (
                    <li key={item.product_id ?? index} className="order-item">
                      <div className="order-item-info">
                        <span className="order-item-name">
                          {displayValue(item.name)}
                        </span>
                        <span className="order-item-qty">
                          الكمية: {item.quantity ?? 1}
                          {item.unit_price != null &&
                            ` × ${formatMoney(item.unit_price, orderInfo.currency)}`}
                        </span>
                      </div>
                      <span className="order-item-total ltr">
                        {formatMoney(itemTotal(item), orderInfo.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="order-totals">
                  {orderInfo.subtotal != null && (
                    <div className="order-total-row">
                      <span>المجموع الفرعي</span>
                      <span className="ltr">
                        {formatMoney(orderInfo.subtotal, orderInfo.currency)}
                      </span>
                    </div>
                  )}
                  {orderInfo.shipping != null && Number(orderInfo.shipping) !== 0 && (
                    <div className="order-total-row">
                      <span>الشحن</span>
                      <span className="ltr">
                        {formatMoney(orderInfo.shipping, orderInfo.currency)}
                      </span>
                    </div>
                  )}
                  {orderInfo.total != null && (
                    <div className="order-total-row order-total-final">
                      <span>الإجمالي</span>
                      <span className="ltr">
                        {formatMoney(orderInfo.total, orderInfo.currency)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="detail-item detail-full">
              <span className="detail-label">تفاصيل الطلب</span>
              <span className="detail-value detail-pre">
                {displayValue(order['order-info'])}
              </span>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={toggling}
          >
            إغلاق
          </button>
          <button
            type="button"
            className={`btn ${isCompleted ? 'btn-warning' : 'btn-success'}`}
            onClick={handleToggle}
            disabled={toggling}
          >
            {toggling
              ? 'جارٍ الحفظ...'
              : isCompleted
                ? 'إعادة فتح الطلب'
                : 'تحديد كمكتمل'}
          </button>
        </div>
      </div>
    </div>
  )
}
