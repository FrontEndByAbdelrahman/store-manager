import { useMemo, useState } from 'react'
import { formatDate, normalizeSearch, shortId, statusLabel } from '../lib/format'
import { orderInfoSummary } from '../lib/orderInfo'
import { downloadCsv } from '../lib/export'

const FILTERS = [
  { id: 'all', label: 'جميع الطلبات' },
  { id: 'completed', label: 'الطلبات المكتملة' },
  { id: 'pending', label: 'الطلبات غير المكتملة' },
]

const DATE_FILTERS = [
  { id: 'all', label: 'كل الفترات' },
  { id: 'today', label: 'اليوم' },
  { id: 'week', label: 'آخر 7 أيام' },
  { id: 'month', label: 'آخر 30 يوم' },
]

function periodStart(period) {
  if (period === 'all') return null
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  if (period === 'week') start.setDate(start.getDate() - 6)
  if (period === 'month') start.setDate(start.getDate() - 29)
  return start
}

function LoadingState() {
  return (
    <div className="state">
      <div className="spinner" />
      <p>جاري تحميل الطلبات...</p>
    </div>
  )
}

export default function OrdersPage({ orders, loading, onViewOrder }) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')

  const counts = useMemo(() => ({
    all: orders.length,
    completed: orders.filter((o) => o.status === 'completed').length,
    pending: orders.filter((o) => o.status === 'pending').length,
  }), [orders])

  const dateCounts = useMemo(() => {
    const result = { all: orders.length, today: 0, week: 0, month: 0 }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const weekStart = new Date(today)
    weekStart.setDate(weekStart.getDate() - 6)
    const monthStart = new Date(today)
    monthStart.setDate(monthStart.getDate() - 29)

    orders.forEach((order) => {
      const d = new Date(order.created_at)
      if (Number.isNaN(d.getTime())) return
      if (d >= today) result.today += 1
      if (d >= weekStart) result.week += 1
      if (d >= monthStart) result.month += 1
    })
    return result
  }, [orders])

  const filteredOrders = useMemo(() => {
    const q = normalizeSearch(query)
    const start = periodStart(dateFilter)
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false
      if (start) {
        const d = new Date(order.created_at)
        if (Number.isNaN(d.getTime()) || d < start) return false
      }
      if (!q) return true
      return (
        normalizeSearch(order['full-name']).includes(q) ||
        normalizeSearch(order.phone).includes(q)
      )
    })
  }, [orders, query, statusFilter, dateFilter])

  const handleExport = () => {
    const headers = [
      'رقم الطلب',
      'اسم العميل',
      'رقم الهاتف',
      'تفاصيل الطلب',
      'إجمالي السعر',
      'تاريخ الطلب',
      'الحالة',
    ]
    const rows = filteredOrders.map((order) => [
      `#${shortId(order.id)}`,
      order['full-name'] ?? '',
      order.phone ?? '',
      orderInfoSummary(order['order-info']) ?? order['order-info'] ?? '',
      order['total-price'] ?? '',
      formatDate(order.created_at),
      statusLabel(order.status),
    ])
    const date = new Date().toISOString().slice(0, 10)
    downloadCsv(`orders-${date}.csv`, headers, rows)
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">الطلبات</h1>
        <p className="page-sub">عرض جميع طلبات المتجر والبحث فيها</p>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            placeholder="ابحث باسم العميل أو رقم الهاتف..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="button" className="btn btn-ghost" onClick={handleExport}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <path d="m7 10 5 5 5-5" />
            <path d="M12 15V3" />
          </svg>
          تصدير CSV
        </button>
      </div>

      <div className="filter-row">
        <span className="filter-row-label">الحالة:</span>
        <div className="filter-chips">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip ${statusFilter === f.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(f.id)}
            >
              {f.label}
              <span className="chip-count">{counts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="filter-row">
        <span className="filter-row-label">الفترة:</span>
        <div className="filter-chips">
          {DATE_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip ${dateFilter === f.id ? 'active' : ''}`}
              onClick={() => setDateFilter(f.id)}
            >
              {f.label}
              <span className="chip-count">{dateCounts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {loading ? (
          <LoadingState />
        ) : filteredOrders.length === 0 ? (
          <div className="state">
            <p>{orders.length === 0 ? 'لا توجد طلبات بعد' : 'لا توجد نتائج مطابقة'}</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>رقم الطلب</th>
                  <th>اسم العميل</th>
                  <th>رقم الهاتف</th>
                  <th>تفاصيل الطلب</th>
                  <th>إجمالي السعر</th>
                  <th>تاريخ الطلب</th>
                  <th>الحالة</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="cell-strong ltr">#{shortId(order.id)}</td>
                    <td className="cell-strong">{order['full-name'] || '—'}</td>
                    <td className="ltr">{order.phone || '—'}</td>
                    <td>
                      <span
                        className="cell-truncate"
                        title={orderInfoSummary(order['order-info']) ?? order['order-info']}
                      >
                        {orderInfoSummary(order['order-info']) ??
                          order['order-info'] ??
                          '—'}
                      </span>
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
    </div>
  )
}
