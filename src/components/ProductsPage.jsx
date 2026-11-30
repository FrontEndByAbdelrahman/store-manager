import { useMemo, useState } from 'react'
import { displayValue, formatDate, formatNumber, normalizeSearch } from '../lib/format'
import { downloadCsv } from '../lib/export'
import ProductFormModal from './ProductFormModal'

const STOCK_FILTERS = [
  { id: 'all', label: 'كل المنتجات' },
  { id: 'low', label: 'مخزون منخفض' },
  { id: 'out', label: 'نفد المخزون' },
]

function isLowStock(stock) {
  const n = Number(stock)
  return Number.isFinite(n) && n > 0 && n <= 5
}

function isOutOfStock(stock) {
  const n = Number(stock)
  return Number.isFinite(n) && n <= 0
}

function ProductThumb({ product }) {
  const [failed, setFailed] = useState(false)

  if (!product.image || failed) {
    return (
      <div className="product-thumb product-thumb-empty">
        {String(product.name ?? '?').trim().charAt(0) || '?'}
      </div>
    )
  }
  return (
    <img
      className="product-thumb"
      src={product.image}
      alt={product.name}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}

function StockBadge({ stock }) {
  const value = Number(stock)
  if (!Number.isFinite(value)) return <span className="cell-muted">—</span>
  if (value <= 0) return <span className="badge badge-danger">نفد</span>
  if (value <= 5) return <span className="badge badge-warning">{value}</span>
  return <span className="badge badge-success">{value}</span>
}

export default function ProductsPage({
  products,
  loading,
  addProduct,
  updateProduct,
  deleteProduct,
}) {
  const [query, setQuery] = useState('')
  const [stockFilter, setStockFilter] = useState('all')
  const [modal, setModal] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [stockBusyId, setStockBusyId] = useState(null)

  const stockCounts = useMemo(() => ({
    all: products.length,
    low: products.filter((p) => isLowStock(p.stock)).length,
    out: products.filter((p) => isOutOfStock(p.stock)).length,
  }), [products])

  const filteredProducts = useMemo(() => {
    const q = normalizeSearch(query)
    return products.filter((product) => {
      if (stockFilter === 'low' && !isLowStock(product.stock)) return false
      if (stockFilter === 'out' && !isOutOfStock(product.stock)) return false
      if (!q) return true
      return (
        normalizeSearch(product.name).includes(q) ||
        normalizeSearch(product.description).includes(q)
      )
    })
  }, [products, query, stockFilter])

  const handleSave = async (payload) => {
    const result =
      modal?.mode === 'edit'
        ? await updateProduct(modal.product.id, payload)
        : await addProduct(payload)
    return Boolean(result)
  }

  const handleDelete = async (product) => {
    setDeleting(true)
    const ok = await deleteProduct(product.id)
    setDeleting(false)
    if (ok) setConfirmDeleteId(null)
  }

  const changeStock = async (product, delta) => {
    const current = Number(product.stock)
    if (!Number.isFinite(current)) return
    const next = Math.max(0, current + delta)
    if (next === current) return
    setStockBusyId(product.id)
    await updateProduct(product.id, { stock: next })
    setStockBusyId(null)
  }

  const handleExport = () => {
    const headers = ['#', 'الاسم', 'السعر', 'المخزون', 'الوصف', 'تاريخ الإضافة']
    const rows = filteredProducts.map((p) => [
      p.id,
      p.name ?? '',
      p.price ?? '',
      p.stock ?? '',
      p.description ?? '',
      formatDate(p.created_at),
    ])
    const date = new Date().toISOString().slice(0, 10)
    downloadCsv(`products-${date}.csv`, headers, rows)
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">المنتجات</h1>
        <p className="page-sub">إدارة منتجات المتجر وإضافة منتجات جديدة</p>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            placeholder="ابحث عن منتج بالاسم أو الوصف..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="toolbar-actions">
          <button type="button" className="btn btn-ghost" onClick={handleExport}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="m7 10 5 5 5-5" />
              <path d="M12 15V3" />
            </svg>
            تصدير CSV
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModal({ mode: 'add' })}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            إضافة منتج
          </button>
        </div>
      </div>

      <div className="filter-row">
        <span className="filter-row-label">المخزون:</span>
        <div className="filter-chips">
          {STOCK_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip ${stockFilter === f.id ? 'active' : ''}`}
              onClick={() => setStockFilter(f.id)}
            >
              {f.label}
              <span className="chip-count">{stockCounts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="state">
            <div className="spinner" />
            <p>جاري تحميل المنتجات...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="state">
            <p>{products.length === 0 ? 'لا توجد منتجات بعد' : 'لا توجد نتائج مطابقة'}</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الصورة</th>
                  <th>الاسم</th>
                  <th>السعر</th>
                  <th>المخزون</th>
                  <th>الوصف</th>
                  <th>تاريخ الإضافة</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const stockNum = Number(product.stock)
                  const hasStock = Number.isFinite(stockNum)
                  return (
                    <tr key={product.id}>
                      <td>
                        <ProductThumb product={product} />
                      </td>
                      <td className="cell-strong">{displayValue(product.name)}</td>
                      <td className="ltr">
                        {product.price !== null && product.price !== undefined
                          ? formatNumber(product.price)
                          : '—'}
                      </td>
                      <td>
                        {hasStock ? (
                          <div className="stock-stepper">
                            <button
                              type="button"
                              className="stock-btn"
                              disabled={stockBusyId === product.id}
                              onClick={() => changeStock(product, -1)}
                              aria-label="إنقاص المخزون"
                            >
                              −
                            </button>
                            <StockBadge stock={product.stock} />
                            <button
                              type="button"
                              className="stock-btn"
                              disabled={stockBusyId === product.id}
                              onClick={() => changeStock(product, 1)}
                              aria-label="زيادة المخزون"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <StockBadge stock={product.stock} />
                        )}
                      </td>
                      <td>
                        <span className="cell-truncate" title={product.description}>
                          {displayValue(product.description)}
                        </span>
                      </td>
                      <td className="cell-muted">{formatDate(product.created_at)}</td>
                      <td>
                        {confirmDeleteId === product.id ? (
                          <div className="row-confirm">
                            <span className="confirm-text">تأكيد الحذف؟</span>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(product)}
                              disabled={deleting}
                            >
                              {deleting ? '...' : 'نعم'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={deleting}
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setModal({ mode: 'edit', product })}
                            >
                              تعديل
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm btn-danger-text"
                              onClick={() => setConfirmDeleteId(product.id)}
                            >
                              حذف
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <ProductFormModal
          product={modal.mode === 'edit' ? modal.product : null}
          onClose={() => setModal(null)}
          onSubmit={handleSave}
        />
      )}
    </div>
  )
}
