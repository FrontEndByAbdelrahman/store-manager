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

export function timeAgo(date) {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) return ''
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000)
  if (seconds < 60) return 'الآن'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `منذ ${minutes} دقيقة`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `منذ ${hours} ساعة`
  const days = Math.floor(hours / 24)
  if (days < 30) return `منذ ${days} يوم`
  return formatDate(d)
}
