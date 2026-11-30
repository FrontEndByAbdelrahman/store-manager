import { useMemo, useState } from 'react'
import { formatDate, normalizeSearch, shortId, statusLabel } from '../lib/format'
import { orderInfoSummary } from '../lib/orderInfo'

const FILTERS = [
  { id: 'all', label: 'جميع الطلبات' },
  { id: 'completed', label: 'الطلبات المكتملة' },
  { id: 'pending', label: 'الطلبات غير المكتملة' },
]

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

  const counts = useMemo(() => ({
    all: orders.length,
    completed: orders.filter((o) => o.status === 'completed').length,
    pending: orders.filter((o) => o.status === 'pending').length,
  }), [orders])

  const filteredOrders = useMemo(() => {
    const q = normalizeSearch(query)
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false
      if (!q) return true
      return (
        normalizeSearch(order['full-name']).includes(q) ||
        normalizeSearch(order.phone).includes(q)
      )
    })
  }, [orders, query, statusFilter])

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

      <div className="card">
        {loading ? (
          <LoadingState />
        ) : filteredOrders.length === 0 ? (
          <div className="state">
            <p>{orders.length === 0 ? 'لا توجد طلبات بعد' : 'لا توجد نتائج مطابقة للبحث'}</p>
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
