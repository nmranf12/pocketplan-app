import { SAVING_ID, BILL_ID, emptyPlan } from './defaults.js'
import { addMonths, daysInMonth, strToDate, dateToStr } from './format.js'

const isSaving = (cats, id) => cats.find((c) => c.id === id)?.kind === 'saving'

// Ringkasan AKTUAL satu bulan. Tabungan dipisah dari pengeluaran konsumtif:
//   sisa = pemasukan - pengeluaran - tabungan   (tiap rupiah hanya dikurangi sekali)
export function summarize(state, ym) {
  let income = 0, spent = 0, saved = 0
  const byCat = {}
  for (const t of state.transactions) {
    if (!t.date.startsWith(ym) || t.type === 'transfer') continue   // transfer antar dompet bukan pemasukan/pengeluaran
    if (t.type === 'income') { income += t.amount; continue }
    if (isSaving(state.categories, t.categoryId)) saved += t.amount
    else spent += t.amount
    byCat[t.categoryId] = (byCat[t.categoryId] || 0) + t.amount
  }
  return { income, spent, saved, byCat, remaining: income - spent - saved }
}

export function getPlan(state, ym) { return { ...emptyPlan(), ...(state.plans[ym] || {}) } }

// Nilai rencana untuk satu kategori: Tagihan = total daftar tagihan, Tabungan = target, lainnya = budget.
export function plannedFor(plan, catId) {
  if (catId === BILL_ID) return plan.bills.reduce((a, b) => a + (Number(b.amount) || 0), 0)
  if (catId === SAVING_ID) return Number(plan.savingsTarget) || 0
  return Number(plan.budgets[catId]) || 0
}

export function planTotals(state, ym) {
  const plan = getPlan(state, ym)
  let planned = 0, plannedSpend = 0
  const shown = new Set(state.settings.budgetCatIds || [])
  for (const c of state.categories) {
    if (c.id !== BILL_ID && c.id !== SAVING_ID && !shown.has(c.id)) continue   // kategori yang disembunyikan dari budget tidak dihitung
    const v = plannedFor(plan, c.id)
    planned += v
    if (c.kind !== 'saving') plannedSpend += v
  }
  const savings = plannedFor(plan, SAVING_ID)
  return { plan, planned, plannedSpend, savings, income: Number(plan.income) || 0, estimatedRemaining: (Number(plan.income) || 0) - planned }
}

export function dueDateOf(ym, dueDay) {
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, Math.min(dueDay, daysInMonth(y, m - 1)))
}

export function nextPayday(todayDate, paydayDay) {
  const t = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate())
  let c = new Date(t.getFullYear(), t.getMonth(), Math.min(paydayDay, daysInMonth(t.getFullYear(), t.getMonth())))
  if (c <= t) {
    const ny = t.getMonth() === 11 ? t.getFullYear() + 1 : t.getFullYear()
    const nm = (t.getMonth() + 1) % 12
    c = new Date(ny, nm, Math.min(paydayDay, daysInMonth(ny, nm)))
  }
  return c
}

export const daysBetween = (a, b) => Math.round((b - a) / 86400000)

// Tagihan yang belum dibayar & harus disisihkan sampai gajian berikutnya.
export function reservedBills(state, todayS) {
  const today = strToDate(todayS)
  const ym = todayS.slice(0, 7)
  const payday = nextPayday(today, state.settings.paydayDay)
  const payYm = dateToStr(payday).slice(0, 7)
  const list = []
  for (const b of state.bills) {
    if (!b.paid[ym]) list.push({ ...b, ym, due: dueDateOf(ym, b.dueDay) })
    if (payYm !== ym && !b.paid[payYm]) {
      const due = dueDateOf(payYm, b.dueDay)
      if (due < payday) list.push({ ...b, ym: payYm, due })
    }
  }
  list.sort((a, b) => a.due - b.due)
  return { list, total: list.reduce((a, b) => a + b.amount, 0), payday }
}

// Semua angka Beranda dihitung dari sini (satu sumber kebenaran).
export function homeStats(state, todayS) {
  const ym = todayS.slice(0, 7)
  const s = summarize(state, ym)
  const { plan, plannedSpend, savings: savingsTarget } = planTotals(state, ym)
  const rb = reservedBills(state, todayS)
  const savingLeft = Math.max(0, savingsTarget - s.saved)
  const allocated = rb.total + savingLeft            // disisihkan, belum keluar
  const free = s.income - s.spent - s.saved - allocated
  const today = strToDate(todayS)
  const daysLeft = Math.max(1, daysBetween(today, rb.payday))
  const spentToday = state.transactions
    .filter((t) => t.type === 'expense' && t.date === todayS && !isSaving(state.categories, t.categoryId))
    .reduce((a, t) => a + t.amount, 0)
  const pool = free + spentToday                     // dana bebas sebelum belanja hari ini
  const allowance = Math.max(0, Math.floor(pool / daysLeft))
  const todayLeft = allowance - spentToday
  let usedPct = 0, usedLabel = ''
  if (plannedSpend > 0) { usedPct = s.spent / plannedSpend; usedLabel = 'dari budget bulan ini' }
  else if (s.income > 0) { usedPct = (s.spent + s.saved) / s.income; usedLabel = 'dari pemasukan' }
  return { ...s, ym, plan, plannedSpend, rb, savingLeft, allocated, free, daysLeft, payday: rb.payday,
    spentToday, allowance, todayLeft, usedPct, usedLabel }
}

export function monthlySeries(state, endYm, n = 6) {
  const out = []
  for (let i = n - 1; i >= 0; i--) {
    const ym = addMonths(endYm, -i)
    const s = summarize(state, ym)
    out.push({ ym, income: s.income, spent: s.spent, saved: s.saved })
  }
  return out
}

// Saldo tiap dompet = saldo awal + pemasukan - pengeluaran(termasuk tabungan) + transfer masuk - transfer keluar
export function walletBalances(state) {
  const b = {}
  for (const w of state.wallets) b[w.id] = Number(w.initial) || 0
  for (const t of state.transactions) {
    if (t.type === 'income') b[t.walletId] = (b[t.walletId] || 0) + t.amount
    else if (t.type === 'expense') b[t.walletId] = (b[t.walletId] || 0) - t.amount
    else if (t.type === 'transfer') {
      b[t.walletId] = (b[t.walletId] || 0) - t.amount
      b[t.toWalletId] = (b[t.toWalletId] || 0) + t.amount
    }
  }
  return b
}
