const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const EXT_AR_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

export function toLatinDigits(value) {
  return String(value ?? '')
    .replace(/[٠-٩]/g, (d) => AR_DIGITS.indexOf(d))
    .replace(/[۰-۹]/g, (d) => EXT_AR_DIGITS.indexOf(d))
}

export function parsePrice(value) {
  const n = parseFloat(toLatinDigits(value).replace(/[^\d.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)
}

export function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function shortId(id) {
  return id ? String(id).slice(0, 8) : '—'
}

export function statusLabel(status) {
  return status === 'completed' ? 'مكتمل' : 'غير مكتمل'
}

export function normalizeSearch(value) {
  return toLatinDigits(value).toLowerCase().trim()
}

export function displayValue(value) {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}
