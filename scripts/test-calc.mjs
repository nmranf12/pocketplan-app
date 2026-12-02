import assert from 'node:assert/strict'
import { defaultState, normalize } from '../src/lib/defaults.js'
import { summarize, homeStats, planTotals, nextPayday, monthlySeries, walletBalances } from '../src/lib/calc.js'
import { formatRupiah, addMonths } from '../src/lib/format.js'

let n = 0
const t = (name, fn) => { fn(); n++; console.log('ok -', name) }

const tx = (type, amount, categoryId, date, walletId = 'tunai', toWalletId = null) => ({ id: Math.random().toString(36), type, amount, categoryId, date, walletId, toWalletId, name: '', note: '' })

t('format rupiah', () => {
  assert.equal(formatRupiah(1500000), 'Rp 1.500.000')
  assert.equal(formatRupiah(-2500), '-Rp 2.500')
  assert.equal(formatRupiah(5, { hidden: true }), 'Rp •••••')
})

t('tabungan tidak dihitung sebagai pengeluaran & tidak dikurangi dua kali', () => {
  const s = defaultState()
  s.transactions = [tx('income', 5000000, null, '2026-12-01'), tx('expense', 100000, 'makan', '2026-12-02'), tx('expense', 500000, 'tabungan', '2026-12-02')]
  const r = summarize(s, '2026-12')
  assert.equal(r.income, 5000000); assert.equal(r.spent, 100000); assert.equal(r.saved, 500000)
  assert.equal(r.remaining, 4400000)
})

t('data bulan lain terpisah', () => {
  const s = defaultState()
  s.transactions = [tx('expense', 100, 'makan', '2026-11-30'), tx('expense', 200, 'makan', '2026-12-01')]
  assert.equal(summarize(s, '2026-11').spent, 100)
  assert.equal(summarize(s, '2026-12').spent, 200)
})

t('nextPayday', () => {
  assert.equal(nextPayday(new Date(2026, 11, 2), 25).getDate(), 25)
  const p = nextPayday(new Date(2026, 11, 25), 25) // hari gajian -> bulan depan
  assert.equal(p.getMonth(), 0); assert.equal(p.getFullYear(), 2027)
  assert.equal(nextPayday(new Date(2027, 0, 30), 31).getDate(), 31)
  assert.equal(nextPayday(new Date(2027, 1, 10), 31).getDate(), 28) // Februari
})

t('jatah harian: tidak menyusut karena belanja hari ini, sisa berkurang', () => {
  const s = defaultState()
  s.settings.paydayDay = 25
  s.transactions = [tx('income', 3000000, null, '2026-12-01')]
  const a = homeStats(s, '2026-12-02')           // 23 hari menuju 25 Des
  assert.equal(a.daysLeft, 23)
  assert.equal(a.allowance, Math.floor(3000000 / 23))
  s.transactions.push(tx('expense', 50000, 'makan', '2026-12-02'))
  const b = homeStats(s, '2026-12-02')
  assert.equal(b.allowance, a.allowance)
  assert.equal(b.todayLeft, a.allowance - 50000)
  assert.equal(b.free, 3000000 - 50000)
})

t('tagihan belum dibayar & sisa target tabungan disisihkan, tidak dobel setelah dibayar', () => {
  const s = defaultState()
  s.transactions = [tx('income', 4000000, null, '2026-12-01')]
  s.bills = [{ id: 'b1', name: 'Wifi', amount: 350000, dueDay: 10, paid: {} }]
  s.plans['2026-12'] = { income: 4000000, budgets: {}, bills: [], savingsTarget: 600000 }
  let h = homeStats(s, '2026-12-02')
  assert.equal(h.allocated, 350000 + 600000)
  assert.equal(h.free, 4000000 - 950000)
  // bayar tagihan: jadi transaksi, flag paid -> reservasi hilang, pengeluaran naik, total sama
  const pay = tx('expense', 350000, 'tagihan', '2026-12-02')
  s.transactions.push(pay); s.bills[0].paid['2026-12'] = pay.id
  h = homeStats(s, '2026-12-02')
  assert.equal(h.free, 4000000 - 350000 - 600000)
  // menabung sebagian: sisa target berkurang, total tidak dikurangi dua kali
  s.transactions.push(tx('expense', 200000, 'tabungan', '2026-12-02'))
  h = homeStats(s, '2026-12-02')
  assert.equal(h.savingLeft, 400000)
  assert.equal(h.free, 4000000 - 350000 - 200000 - 400000)
})

t('rencana terpisah dari aktual', () => {
  const s = defaultState()
  s.plans['2027-01'] = { income: 5000000, budgets: { makan: 1000000, transport: 300000, hiburan: 999999 }, bills: [{ id: 'x', name: 'Kos', amount: 1500000 }], savingsTarget: 500000 }
  const p = planTotals(s, '2027-01')
  assert.equal(p.planned, 3300000)
  assert.equal(p.estimatedRemaining, 1700000)
  assert.equal(summarize(s, '2027-01').spent, 0)
  assert.equal(s.transactions.length, 0)
})

t('seri bulanan & addMonths', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01')
  assert.equal(addMonths('2026-01', -1), '2025-12')
  assert.equal(monthlySeries(defaultState(), '2026-12', 6).length, 6)
})

t('normalize menolak file asing & membersihkan data', () => {
  assert.throws(() => normalize({ foo: 1 }, { strict: true }))
  const d = normalize({ app: 'pocketplan', transactions: [{ id: 1, type: 'expense', amount: 'x', date: '2026-01-01' }, { id: 2, type: 'expense', amount: 10, categoryId: 'ngawur', date: '2026-01-01' }] }, { strict: true })
  assert.equal(d.transactions.length, 1)
  assert.equal(d.transactions[0].categoryId, 'lainnya')
  assert.equal(d.categories.length, 8)
})

t('saldo dompet: pemasukan, pengeluaran, transfer; transfer bukan pemasukan/pengeluaran', () => {
  const s = defaultState()
  s.wallets.find((w) => w.id === 'ovo').initial = 10000
  s.transactions = [
    tx('income', 5000000, null, '2026-12-01', 'bank'),
    tx('expense', 100000, 'makan', '2026-12-02', 'tunai'),
    tx('transfer', 1000000, null, '2026-12-02', 'bank', 'ovo'),
    tx('expense', 50000, 'makan', '2026-12-02', 'ovo'),
    tx('transfer', 200000, null, '2026-12-02', 'bank', 'tunai'),
  ]
  const b = walletBalances(s)
  assert.equal(b.bank, 5000000 - 1000000 - 200000)
  assert.equal(b.ovo, 10000 + 1000000 - 50000)
  assert.equal(b.tunai, -100000 + 200000)
  const total = Object.values(b).reduce((a, x) => a + x, 0)
  assert.equal(total, 10000 + 5000000 - 150000)       // transfer tidak mengubah total
  const sum = summarize(s, '2026-12')
  assert.equal(sum.income, 5000000); assert.equal(sum.spent, 150000)
})

t('normalize: data lama tanpa dompet tetap valid', () => {
  const d = normalize({ app: 'pocketplan', transactions: [{ id: 'a', type: 'expense', amount: 10, categoryId: 'makan', date: '2026-01-01' }] }, { strict: true })
  assert.equal(d.wallets.length, 4)
  assert.equal(d.transactions[0].walletId, 'tunai')
  const bad = normalize({ app: 'pocketplan', transactions: [{ id: 'b', type: 'transfer', amount: 10, walletId: 'bank', toWalletId: 'bank', date: '2026-01-01' }] }, { strict: true })
  assert.equal(bad.transactions.length, 0)
})

t('normalize: calc budget per hari dipertahankan & dibersihkan', () => {
  const d = normalize({ app: 'pocketplan', transactions: [], plans: { '2027-01': { income: 1, budgets: { makan: 450000 }, calc: { makan: { perDay: 15000, days: 30 }, transport: { perDay: 'x', days: 3 } } } } }, { strict: true })
  assert.deepEqual(d.plans['2027-01'].calc, { makan: { perDay: 15000, days: 30 } })
  assert.equal(planTotals(d, '2027-01').planned, 450000)
})

t('budget hanya menghitung kategori yang tampil (default 3), kategori lain disembunyikan', () => {
  const s = defaultState()
  assert.deepEqual(s.settings.budgetCatIds, ['makan', 'transport', 'kebutuhan'])
  s.plans['2027-02'] = { income: 0, budgets: { makan: 100, hiburan: 500 }, calc: {}, bills: [], savingsTarget: 0 }
  assert.equal(planTotals(s, '2027-02').planned, 100)          // hiburan tidak ditampilkan -> tidak dihitung
  s.settings.budgetCatIds.push('hiburan')
  assert.equal(planTotals(s, '2027-02').planned, 600)
})

t('normalize: kategori bawaan yang dihapus tidak muncul lagi; kategori sistem tetap ada', () => {
  const d = normalize({ app: 'pocketplan', transactions: [], categories: [{ id: 'makan', name: 'Makan', kind: 'expense' }] }, { strict: true })
  assert.deepEqual(d.categories.map((c) => c.id).sort(), ['lainnya', 'makan', 'tabungan', 'tagihan'])
  assert.deepEqual(d.settings.budgetCatIds, ['makan'])          // data lama: tidak menambah kategori yang sudah dihapus
})

console.log(`\n${n} tes lulus`)
