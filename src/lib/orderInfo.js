import { formatNumber } from './format'

export function parseOrderInfo(value) {
  if (!value) return null
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value
    return parsed && Array.isArray(parsed.items) ? parsed : null
  } catch {
    return null
  }
}

export function orderInfoSummary(value) {
  const info = parseOrderInfo(value)
  if (!info) return null
  const { items } = info
  if (items.length === 1) {
    const item = items[0] ?? {}
    return `${item.name ?? 'منتج'} ×${item.quantity ?? 1}`
  }
  return `${items.length} منتجات`
}

export function itemTotal(item) {
  const qty = Number(item?.quantity) || 1
  const line = Number(item?.line_total)
  if (Number.isFinite(line)) return line
  return (Number(item?.unit_price) || 0) * qty
}

export function formatMoney(amount, currency) {
  const n = Number(amount)
  if (!Number.isFinite(n)) return '—'
  try {
    return new Intl.NumberFormat('ar-EG-u-nu-latn', {
      style: 'currency',
      currency: currency || 'EGP',
    }).format(n)
  } catch {
    return `${formatNumber(n)} ${currency ?? ''}`.trim()
  }
}
