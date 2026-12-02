const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember']
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']
export { MONTHS, MONTHS_SHORT }

const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export function formatRupiah(n, { hidden = false, sign = false } = {}) {
  const v = Math.round(Number(n) || 0)
  if (hidden) return 'Rp •••••'
  const abs = nf.format(Math.abs(v))
  const prefix = v < 0 ? '-' : sign && v > 0 ? '+' : ''
  return `${prefix}Rp ${abs}`
}

export function formatNumber(n) {
  if (n === '' || n == null || Number.isNaN(Number(n))) return ''
  return nf.format(Number(n))
}

export function parseNumber(str) {
  const digits = String(str).replace(/\D/g, '')
  return digits === '' ? '' : Number(digits)
}

const pad = (n) => String(n).padStart(2, '0')

export function dateToStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export function todayStr() { return dateToStr(new Date()) }
export function strToDate(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function ymOf(s) { return s.slice(0, 7) }
export function currentYm() { return todayStr().slice(0, 7) }
export function addMonths(ym, n) {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}
export function daysInMonth(y, m0) { return new Date(y, m0 + 1, 0).getDate() }
export function monthLabel(ym, short = false) {
  const [y, m] = ym.split('-').map(Number)
  return short ? `${MONTHS_SHORT[m - 1]} ${String(y).slice(2)}` : `${MONTHS[m - 1]} ${y}`
}
export function formatDateLong(s) {
  const d = strToDate(s)
  const days = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu']
  return `${days[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
}
export function formatDateShort(s) {
  const d = strToDate(s)
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`
}
export function formatDateTime(iso) {
  const d = new Date(iso)
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}.${pad(d.getMinutes())}`
}
export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
}
