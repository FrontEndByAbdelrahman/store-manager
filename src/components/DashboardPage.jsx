import { formatDate, formatNumber, shortId, statusLabel } from '../lib/format'

const statCards = [
  {
    key: 'total',
    label: 'إجمالي الطلبات',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
    ),
    tone: 'slate',
  },
  {
    key: 'completed',
    label: 'طلبات مكتملة',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <path d="m9 11 3 3L22 4" />
      </svg>
    ),
    tone: 'green',
  },
  {
    key: 'pending',
    label: 'طلبات غير مكتملة',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
    tone: 'amber',
  },
  {
    key: 'completedValue',
    label: 'قيمة الطلبات المكتملة',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
        <path d="M12 18V6" />
      </svg>
    ),
    tone: 'teal',
    isMoney: true,
  },
]

function LoadingState() {
  return (
    <div className="state">
      <div className="spinner" />
      <p>جاري تحميل الطلبات...</p>
    </div>
  )
}

export default function DashboardPage({ orders, stats, loading, onNavigate, onViewOrder }) {
  const recentOrders = orders.slice(0, 6)

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">لوحة التحكم</h1>
        <p className="page-sub">نظرة عامة على طلبات المتجر وأداؤها</p>
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <>
          <div className="stats-grid">
            {statCards.map((card) => (
              <div key={card.key} className="stat-card">
                <div className={`stat-icon tone-${card.tone}`}>{card.icon}</div>
                <div>
                  <div className="stat-value">
                    {card.isMoney ? formatNumber(stats[card.key]) : stats[card.key]}
                  </div>
                  <div className="stat-label">{card.label}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">أحدث الطلبات</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('orders')}
              >
                عرض الكل
              </button>
            </div>
            {recentOrders.length === 0 ? (
              <div className="state">
                <p>لا توجد طلبات بعد</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>رقم الطلب</th>
                      <th>اسم العميل</th>
                      <th>إجمالي السعر</th>
                      <th>تاريخ الطلب</th>
                      <th>الحالة</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.id}>
                        <td className="cell-strong ltr">#{shortId(order.id)}</td>
                        <td className="cell-strong">
                          {order['full-name'] || '—'}
                        </td>
                        <td className="ltr">{order['total-price'] || '—'}</td>
                        <td className="cell-muted">{formatDate(order.created_at)}</td>
                        <td>
                          <span className={`badge badge-${order.status === 'completed' ? 'success' : 'warning'}`}>
                            {statusLabel(order.status)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onViewOrder(order)}
                          >
                            التفاصيل
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
