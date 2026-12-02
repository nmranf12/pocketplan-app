// Struktur data (disimpan di LocalStorage dengan key "pocketplan:v1"):
// {
//   app: 'pocketplan', version: 1,
//   settings: { name, paydayDay, currency:'IDR', backupEveryDays, lastBackup, hideAmounts },
//   categories: [{ id, name, icon, color, kind:'expense'|'saving', builtin }],
//   transactions: [{ id, type:'expense'|'income', amount, categoryId, name, date:'YYYY-MM-DD', note }],
//   quickAdds: [{ id, name, amount, categoryId, icon }],
//   bills: [{ id, name, amount, dueDay, paid: { 'YYYY-MM': txId } }],   // pengingat tagihan rutin
//   plans: { 'YYYY-MM': { income, budgets:{catId:amount}, bills:[{id,name,amount}], savingsTarget } }
//        ^ RENCANA, terpisah total dari transactions (aktual)
// }

export const SAVING_ID = 'tabungan'
export const BILL_ID = 'tagihan'
export const OTHER_ID = 'lainnya'

export const PALETTE = ['#91A98B', '#F3B7A6', '#F5D982', '#A9C7D8', '#C9B6D9', '#B7D7C2', '#D9B99B', '#EFA9B8']

export const DEFAULT_CATEGORIES = [
  { id: 'makan', name: 'Makan', icon: 'utensils', color: '#F5D982', kind: 'expense', builtin: true },
  { id: 'gojek', name: 'Gojek / Ojek Online', icon: 'bike', color: '#B7D7C2', kind: 'expense', builtin: true },
  { id: 'krl', name: 'KRL', icon: 'train', color: '#A9C7D8', kind: 'expense', builtin: true },
  { id: 'transum', name: 'Transportasi Umum', icon: 'bus', color: '#C9B6D9', kind: 'expense', builtin: true },
  { id: 'belanja', name: 'Belanja / Kebutuhan Pribadi', icon: 'bag', color: '#F3B7A6', kind: 'expense', builtin: true },
  { id: 'tagihan', name: 'Tagihan / Cicilan', icon: 'receipt', color: '#D9B99B', kind: 'expense', builtin: true },
  { id: 'transfer', name: 'Transfer Keluarga', icon: 'heart', color: '#EFA9B8', kind: 'expense', builtin: true },
  { id: 'tabungan', name: 'Tabungan', icon: 'piggy', color: '#91A98B', kind: 'saving', builtin: true },
  { id: 'hiburan', name: 'Hiburan', icon: 'game', color: '#F5D982', kind: 'expense', builtin: true },
  { id: 'lainnya', name: 'Lainnya', icon: 'sparkles', color: '#C9D6C5', kind: 'expense', builtin: true },
]

export const DEFAULT_QUICK_ADDS = [
  { id: 'qa-makan', name: 'Makan siang', amount: 25000, categoryId: 'makan', icon: 'utensils' },
  { id: 'qa-gojek', name: 'Gojek kantor', amount: 20000, categoryId: 'gojek', icon: 'bike' },
  { id: 'qa-krl', name: 'KRL', amount: 6000, categoryId: 'krl', icon: 'train' },
  { id: 'qa-jajan', name: 'Jajan', amount: 10000, categoryId: 'makan', icon: 'cookie' },
  { id: 'qa-kopi', name: 'Kopi', amount: 18000, categoryId: 'makan', icon: 'coffee' },
]

export function emptyPlan() {
  return { income: 0, budgets: {}, bills: [], savingsTarget: 0 }
}

export function defaultState() {
  return {
    app: 'pocketplan',
    version: 1,
    settings: { name: 'Kamu', paydayDay: 25, currency: 'IDR', backupEveryDays: 7, lastBackup: null, hideAmounts: false },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: [],
    quickAdds: DEFAULT_QUICK_ADDS.map((q) => ({ ...q })),
    bills: [],
    plans: {},
  }
}

const isNum = (x) => typeof x === 'number' && Number.isFinite(x)

// Validasi + rapikan data dari LocalStorage / file import. Melempar Error bila bukan data PocketPlan.
export function normalize(raw, { strict = false } = {}) {
  if (!raw || typeof raw !== 'object') throw new Error('Format file tidak dikenali.')
  if (strict && raw.app !== 'pocketplan') throw new Error('File ini bukan backup PocketPlan.')
  if (strict && !Array.isArray(raw.transactions)) throw new Error('Data transaksi tidak ditemukan di file.')
  const base = defaultState()
  const settings = { ...base.settings, ...(raw.settings || {}) }
  settings.paydayDay = Math.min(31, Math.max(1, Math.round(Number(settings.paydayDay)) || 25))
  settings.backupEveryDays = [7, 14, 30].includes(Number(settings.backupEveryDays)) ? Number(settings.backupEveryDays) : 7
  settings.currency = 'IDR'

  let categories = Array.isArray(raw.categories) ? raw.categories.filter((c) => c && c.id && c.name) : base.categories
  // pastikan kategori bawaan penting selalu ada
  for (const d of base.categories) if (!categories.some((c) => c.id === d.id)) categories.push(d)
  categories = categories.map((c) => ({
    id: String(c.id), name: String(c.name), icon: c.icon || 'sparkles', color: c.color || '#C9D6C5',
    kind: c.id === SAVING_ID || c.kind === 'saving' ? 'saving' : 'expense', builtin: !!c.builtin,
  }))
  const catIds = new Set(categories.map((c) => c.id))

  const transactions = (Array.isArray(raw.transactions) ? raw.transactions : [])
    .filter((t) => t && isNum(t.amount) && t.amount > 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.date || ''))
    .map((t) => ({
      id: String(t.id || Math.random().toString(36).slice(2)),
      type: t.type === 'income' ? 'income' : 'expense',
      amount: Math.round(t.amount),
      categoryId: t.type === 'income' ? null : catIds.has(t.categoryId) ? t.categoryId : OTHER_ID,
      name: t.name ? String(t.name) : '',
      date: t.date,
      note: t.note ? String(t.note) : '',
    }))

  const quickAdds = (Array.isArray(raw.quickAdds) ? raw.quickAdds : base.quickAdds)
    .filter((q) => q && q.name && isNum(q.amount))
    .map((q) => ({ id: String(q.id || Math.random().toString(36).slice(2)), name: String(q.name), amount: Math.round(q.amount),
      categoryId: catIds.has(q.categoryId) ? q.categoryId : OTHER_ID, icon: q.icon || 'sparkles' }))

  const bills = (Array.isArray(raw.bills) ? raw.bills : [])
    .filter((b) => b && b.name && isNum(b.amount))
    .map((b) => ({ id: String(b.id || Math.random().toString(36).slice(2)), name: String(b.name), amount: Math.round(b.amount),
      dueDay: Math.min(31, Math.max(1, Math.round(Number(b.dueDay)) || 1)), paid: b.paid && typeof b.paid === 'object' ? b.paid : {} }))

  const plans = {}
  for (const [ym, p] of Object.entries(raw.plans && typeof raw.plans === 'object' ? raw.plans : {})) {
    if (!/^\d{4}-\d{2}$/.test(ym) || !p) continue
    plans[ym] = {
      income: isNum(p.income) ? p.income : 0,
      budgets: p.budgets && typeof p.budgets === 'object' ? p.budgets : {},
      bills: Array.isArray(p.bills) ? p.bills.filter((b) => b && isNum(b.amount)).map((b) => ({ id: String(b.id || Math.random().toString(36).slice(2)), name: String(b.name || 'Tagihan'), amount: b.amount })) : [],
      savingsTarget: isNum(p.savingsTarget) ? p.savingsTarget : 0,
    }
  }
  return { app: 'pocketplan', version: 1, settings, categories, transactions, quickAdds, bills, plans }
}
