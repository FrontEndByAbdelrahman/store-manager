import { useMemo } from 'react'
import { formatDate, formatNumber, parsePrice, shortId, statusLabel } from '../lib/format'
import { formatMoney, itemTotal, parseOrderInfo } from '../lib/orderInfo'

const CHART_DAYS = 14

function localDateKey(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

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

function SalesChart({ days }) {
  const max = Math.max(...days.map((d) => d.total), 1)
  const total = days.reduce((sum, d) => sum + d.total, 0)
  const hasData = days.some((d) => d.total > 0)

  return (
    <div className="card chart-card">
      <div className="card-header">
        <h2 className="card-title">قيمة الطلبات — آخر {CHART_DAYS} يوم</h2>
        {hasData && (
          <span className="chart-total ltr">{formatNumber(total)}</span>
        )}
      </div>
      {!hasData ? (
        <div className="state">
          <p>لا توجد طلبات في هذه الفترة</p>
        </div>
      ) : (
        <div className="chart">
          {days.map((day) => (
            <div className="chart-col" key={day.key} title={`${day.label} — ${formatNumber(day.total)}`}>
              <span className="chart-value">
                {day.total > 0 ? formatNumber(day.total) : ''}
              </span>
              <div
                className={`chart-bar ${day.isToday ? 'today' : ''}`}
                style={{ height: `${Math.max((day.total / max) * 100, day.total > 0 ? 6 : 2)}%` }}
              />
              <span className="chart-label chart-label-full">{day.label}</span>
              <span className="chart-label chart-label-day">{day.date.getDate()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function DashboardPage({ orders, stats, products = [], loading, onNavigate, onViewOrder }) {
  const recentOrders = orders.slice(0, 6)

  const { days, topProducts, lowStockCount } = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayKey = localDateKey(today)

    const dayBuckets = Array.from({ length: CHART_DAYS }, (_, i) => {
      const d = new Date(today)
      d.setDate(d.getDate() - (CHART_DAYS - 1 - i))
      return { key: localDateKey(d), date: d, total: 0 }
    })
    const bucketMap = new Map(dayBuckets.map((b) => [b.key, b]))

    const productMap = new Map()

    orders.forEach((order) => {
      const d = new Date(order.created_at)
      if (!Number.isNaN(d.getTime())) {
        const bucket = bucketMap.get(localDateKey(d))
        if (bucket) bucket.total += parsePrice(order['total-price'])
      }

      const info = parseOrderInfo(order['order-info'])
      if (!info) return
      const currency = info.currency
      info.items.forEach((item) => {
        const name = item?.name || 'منتج'
        const qty = Number(item?.quantity) || 1
        const revenue = Number(item?.line_total) || itemTotal(item)
        const entry = productMap.get(name) ?? { name, qty: 0, revenue: 0, currency }
        entry.qty += qty
        entry.revenue += revenue
        productMap.set(name, entry)
      })
    })

    const top = [...productMap.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)

    const low = products.filter((p) => {
      const n = Number(p.stock)
      return Number.isFinite(n) && n <= 5
    })

    return {
      days: dayBuckets.map((b) => ({
        ...b,
        label: `${b.date.getDate()}/${b.date.getMonth() + 1}`,
        isToday: b.key === todayKey,
      })),
      topProducts: top,
      lowStockCount: low.length,
    }
  }, [orders, products])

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
          {lowStockCount > 0 && (
            <div className="alert alert-warning">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
              <span>
                {lowStockCount} {lowStockCount === 1 ? 'منتج' : 'منتجات'} مخزونه منخفض أو نافد
              </span>
              <button
                type="button"
                className="alert-retry"
                onClick={() => onNavigate('products')}
              >
                عرض المنتجات
              </button>
            </div>
          )}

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

          <div className="dash-grid">
            <SalesChart days={days} />

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">الأكثر طلبًا</h2>
              </div>
              {topProducts.length === 0 ? (
                <div className="state">
                  <p>لا توجد طلبات بعد</p>
                </div>
              ) : (
                <ul className="top-list">
                  {topProducts.map((product, index) => (
                    <li key={product.name} className="top-item">
                      <span className="top-rank">{index + 1}</span>
                      <span className="top-name">{product.name}</span>
                      <span className="top-qty">×{product.qty}</span>
                      <span className="top-revenue ltr">
                        {formatMoney(product.revenue, product.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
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
