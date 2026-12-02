import React, { useMemo, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { TrendingDown, TrendingUp, Copy, Plus, Trash2, Info, Pencil, X } from 'lucide-react'
import { MonthPicker, Card, Segmented, Empty, ProgressBar, Field, RupiahInput, Btn, IconBtn, Sheet, SectionTitle, useConfirm, useToast } from '../components/ui.jsx'
import { Badge } from '../components/art.jsx'
import { CategoryManager } from '../components/Managers.jsx'
import { useMoney } from '../components/TxRow.jsx'
import { useStore } from '../lib/store.jsx'
import { summarize, monthlySeries, planTotals, plannedFor } from '../lib/calc.js'
import { addMonths, currentYm, monthLabel, formatRupiah, uid, daysInMonth, parseNumber } from '../lib/format.js'
import { SAVING_ID, BILL_ID } from '../lib/defaults.js'

export default function Report({ ym, setYm, tab, setTab }) {
  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-black pt-2">Laporan</h1>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'report', label: 'Laporan' }, { value: 'plan', label: 'Rencana & Budget' }]} />
      <MonthPicker ym={ym} onChange={setYm} />
      {tab === 'report' ? <ReportTab ym={ym} /> : <PlanTab ym={ym} />}
    </div>
  )
}

const shortRp = (v) => (v >= 1e6 ? `${+(v / 1e6).toFixed(1)}jt` : v >= 1e3 ? `${Math.round(v / 1e3)}rb` : String(v))

function ReportTab({ ym }) {
  const { state } = useStore()
  const m = useMoney()
  const hidden = state.settings.hideAmounts
  const sum = useMemo(() => summarize(state, ym), [state, ym])
  const prev = useMemo(() => summarize(state, addMonths(ym, -1)), [state, ym])
  const series = useMemo(() => monthlySeries(state, ym, 6).map((s) => ({ ...s, label: monthLabel(s.ym, true).split(' ')[0] })), [state, ym])
  const cats = state.categories.map((c) => ({ ...c, total: sum.byCat[c.id] || 0 })).filter((c) => c.total > 0).sort((a, b) => b.total - a.total)
  const maxCat = cats[0]?.total || 1
  const anyData = series.some((s) => s.income || s.spent || s.saved)
  const diff = sum.spent - prev.spent
  const pct = prev.spent > 0 ? Math.round((diff / prev.spent) * 100) : null

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3">
        <Big label="Total pemasukan" value={m(sum.income)} bg="#C9D6C5" />
        <div className="grid grid-cols-2 gap-3">
          <Big label="Total pengeluaran" value={m(sum.spent)} bg="#F9DDD3" />
          <Big label="Total tabungan" value={m(sum.saved)} bg="#FAEBB9" />
        </div>
      </div>

      <Card className="p-4">
        <p className="font-black mb-1">Perbandingan dengan {monthLabel(addMonths(ym, -1)).split(' ')[0]}</p>
        {prev.spent === 0 && sum.spent === 0 ? (
          <p className="text-sm font-bold text-ink-soft">Belum ada pengeluaran di kedua bulan.</p>
        ) : (
          <div className="flex items-center gap-3">
            <Badge icon={diff > 0 ? 'receipt' : 'piggy'} color={diff > 0 ? '#F3B7A6' : '#B7D7C2'} />
            <div>
              <p className="font-black flex items-center gap-1.5">
                {diff > 0 ? <TrendingUp size={18} strokeWidth={3} /> : <TrendingDown size={18} strokeWidth={3} />}
                {diff === 0 ? 'Sama persis' : `${diff > 0 ? 'Naik' : 'Turun'} ${m(Math.abs(diff))}`}
                {pct !== null && diff !== 0 && <span className="text-sm text-ink-soft"> ({Math.abs(pct)}%)</span>}
              </p>
              <p className="text-xs font-bold text-ink-soft">Bulan lalu {m(prev.spent)} → bulan ini {m(sum.spent)}</p>
            </div>
          </div>
        )}
      </Card>

      <section>
        <SectionTitle>Pemasukan vs pengeluaran · 6 bulan</SectionTitle>
        <Card className="p-3 pt-4">
          {anyData ? (
            <>
              <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer>
                  <BarChart data={series} margin={{ top: 4, right: 6, left: -14, bottom: 0 }} barGap={2}>
                    <CartesianGrid strokeDasharray="3 4" stroke="#302A2822" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fontWeight: 800, fill: '#302A28' }} axisLine={{ stroke: '#302A28', strokeWidth: 2 }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fontWeight: 700, fill: '#6B605B' }} tickFormatter={hidden ? () => '•' : shortRp} axisLine={false} tickLine={false} width={50} />
                    <Tooltip
                      cursor={{ fill: '#F5D98255' }}
                      formatter={(v, name) => [formatRupiah(v, { hidden }), name]}
                      contentStyle={{ borderRadius: 14, border: '2px solid #302A28', fontWeight: 800, background: '#FFFCF7' }}
                    />
                    <Bar dataKey="income" name="Pemasukan" fill="#91A98B" stroke="#302A28" strokeWidth={2} radius={[8, 8, 0, 0]} />
                    <Bar dataKey="spent" name="Pengeluaran" fill="#F3B7A6" stroke="#302A28" strokeWidth={2} radius={[8, 8, 0, 0]} />
                    <Bar dataKey="saved" name="Tabungan" fill="#F5D982" stroke="#302A28" strokeWidth={2} radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 text-xs font-extrabold mt-2">
                <Legend c="#91A98B">Pemasukan</Legend><Legend c="#F3B7A6">Pengeluaran</Legend><Legend c="#F5D982">Tabungan</Legend>
              </div>
            </>
          ) : <Empty title="Grafik masih kosong" text="Mulai catat transaksi, nanti grafiknya muncul di sini." />}
        </Card>
      </section>

      <section>
        <SectionTitle>Berdasarkan kategori</SectionTitle>
        {cats.length === 0 ? (
          <Card><Empty title="Belum ada data" text={`Tidak ada pengeluaran di ${monthLabel(ym)}.`} /></Card>
        ) : (
          <div className="space-y-2.5">
            {cats.map((c) => {
              const base = c.kind === 'saving' ? sum.saved : sum.spent
              return (
                <Card key={c.id} className="p-3 !shadow-pop-sm">
                  <div className="flex items-center gap-3">
                    <Badge icon={c.icon} color={c.color} size={40} />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2"><p className="font-black truncate">{c.name}</p><p className="font-black">{m(c.total)}</p></div>
                      <p className="text-[11px] font-bold text-ink-soft mb-1">{c.kind === 'saving' ? 'Tabungan (bukan pengeluaran)' : `${Math.round((c.total / (base || 1)) * 100)}% dari pengeluaran`}</p>
                      <div className="h-3 rounded-full border-2 border-ink bg-paper overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(c.total / maxCat) * 100}%`, background: c.color }} /></div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

function Legend({ c, children }) { return <span className="flex items-center gap-1.5"><i className="w-3.5 h-3.5 rounded-full border-2 border-ink inline-block" style={{ background: c }} />{children}</span> }
function Big({ label, value, bg }) {
  return <div className="border-[2.5px] border-ink rounded-[24px] p-4 shadow-pop-sm" style={{ background: bg }}><p className="text-xs font-extrabold">{label}</p><p className="text-xl font-black truncate">{value}</p></div>
}

// ---------------- Rencana & Budget (terpisah dari transaksi aktual) ----------------
function PlanTab({ ym }) {
  const { state, dispatch } = useStore()
  const m = useMoney()
  const confirm = useConfirm()
  const toast = useToast()
  const totals = useMemo(() => planTotals(state, ym), [state, ym])
  const { plan } = totals
  const actual = useMemo(() => summarize(state, ym), [state, ym])
  const now = currentYm()
  const isFuture = ym > now
  const isCurrent = ym === now
  const showActual = ym <= now
  const patch = (p) => dispatch({ type: 'plan/set', ym, patch: p })
  const budgetIds = state.settings.budgetCatIds || []
  const budgetCats = budgetIds.map((id) => state.categories.find((c) => c.id === id)).filter((c) => c && c.id !== BILL_ID && c.id !== SAVING_ID)
  const available = state.categories.filter((c) => c.id !== BILL_ID && c.id !== SAVING_ID && !budgetIds.includes(c.id))
  const [addOpen, setAddOpen] = useState(false)
  const addToBudget = (id) => { dispatch({ type: 'settings/set', patch: { budgetCatIds: [...budgetIds, id] } }); toast('Ditambahkan ke budget') }
  const removeFromBudget = async (c) => {
    if (!(await confirm({ title: 'Hapus dari budget?', message: `"${c.name}" disembunyikan dari rencana budget dan tidak ikut dihitung. Kategorinya tetap ada untuk transaksi — bisa ditambahkan lagi kapan saja.`, confirmLabel: 'Hapus dari budget' }))) return
    dispatch({ type: 'settings/set', patch: { budgetCatIds: budgetIds.filter((x) => x !== c.id) } })
    toast('Dihapus dari budget')
  }
  const hasPlan = !!state.plans[ym]
  const [catOpen, setCatOpen] = useState(false)
  const monthDays = daysInMonth(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 1)

  const copyPrev = async () => {
    const prevPlan = state.plans[addMonths(ym, -1)]
    if (!prevPlan) return toast('Bulan sebelumnya belum punya rencana')
    if (hasPlan && !(await confirm({ title: 'Timpa rencana?', message: `Rencana ${monthLabel(ym)} akan diganti dengan salinan bulan sebelumnya.`, confirmLabel: 'Timpa' }))) return
    patch({ ...prevPlan, bills: prevPlan.bills.map((b) => ({ ...b, id: uid() })) })
    toast('Rencana disalin')
  }
  const importBills = () => {
    if (!state.bills.length) return toast('Belum ada tagihan rutin di Beranda → Atur')
    patch({ bills: state.bills.map((b) => ({ id: uid(), name: b.name, amount: b.amount })) })
    toast('Tagihan rutin disalin ke rencana')
  }

  const rem = totals.estimatedRemaining
  return (
    <div className="space-y-5">
      <Card color="#FAEBB9" className="p-3 flex gap-2.5 !shadow-pop-sm">
        <Info size={18} strokeWidth={2.6} className="shrink-0 mt-0.5" />
        <p className="text-xs font-bold leading-snug">
          {isFuture ? 'Rencana' : isCurrent ? 'Budget bulan ini' : 'Rencana'} disimpan terpisah dari transaksi aktual dan bisa kamu ubah kapan saja.
          {isCurrent && ' Angka "terpakai" di bawah diambil dari transaksi nyata.'}
        </p>
      </Card>

      <Card color="#91A98B" className="p-5">
        <p className="text-sm font-extrabold">Estimasi sisa uang · {monthLabel(ym)}</p>
        <p className={`text-3xl font-black ${rem < 0 ? 'text-[#7A2E24]' : ''}`}>{m(rem)}</p>
        <p className="text-xs font-bold mt-1">Pemasukan {m(totals.income)} − total rencana {m(totals.planned)}</p>
        {rem < 0 && <p className="text-xs font-extrabold mt-1">Rencana melebihi estimasi pemasukan 😿</p>}
      </Card>

      <div className="flex gap-2">
        <Btn variant="paper" small className="flex-1" onClick={copyPrev}><Copy size={16} strokeWidth={2.8} /> Salin bulan lalu</Btn>
      </div>

      <Field label="Estimasi pendapatan">
        <RupiahInput value={plan.income || ''} onChange={(v) => patch({ income: v === '' ? 0 : v })} />
        {showActual && <span className="block text-xs font-bold text-ink-soft mt-1 ml-1">Aktual masuk: {m(actual.income)}</span>}
      </Field>

      <section>
        <SectionTitle right={<Btn variant="paper" small onClick={() => setCatOpen(true)}><Pencil size={16} strokeWidth={2.8} /> Kelola</Btn>}>Budget per kategori</SectionTitle>
        <div className="space-y-3">
          {budgetCats.map((c) => (
            <BudgetCard key={c.id} cat={c} plan={plan} patch={patch} used={actual.byCat[c.id] || 0} showActual={showActual} monthDays={monthDays} m={m} onRemove={() => removeFromBudget(c)} />
          ))}
          {budgetCats.length === 0 && <Card><Empty title="Belum ada kategori budget" text="Tambahkan kategori yang mau kamu rencanakan bulan ini." /></Card>}
          <Btn variant="paper" className="w-full" onClick={() => setAddOpen(true)}><Plus size={18} strokeWidth={3} /> Tambah kategori budget</Btn>
        </div>
      </section>

      <section>
        <SectionTitle right={<Btn variant="paper" small onClick={importBills}>Ambil tagihan rutin</Btn>}>Tagihan & cicilan</SectionTitle>
        <div className="space-y-2.5">
          {plan.bills.map((b) => (
            <Card key={b.id} className="p-3 !shadow-pop-sm">
              <div className="flex gap-2 mb-2">
                <input className="pp-input" placeholder="Nama tagihan" maxLength={30} value={b.name} onChange={(e) => patch({ bills: plan.bills.map((x) => (x.id === b.id ? { ...x, name: e.target.value } : x)) })} />
                <button aria-label="Hapus tagihan" className="w-12 shrink-0 rounded-2xl border-2 border-ink bg-peach-soft flex items-center justify-center"
                  onClick={async () => { if (await confirm({ title: 'Hapus tagihan?', message: `"${b.name || 'Tagihan'}" dihapus dari rencana.` })) patch({ bills: plan.bills.filter((x) => x.id !== b.id) }) }}>
                  <Trash2 size={18} strokeWidth={2.6} />
                </button>
              </div>
              <RupiahInput value={b.amount || ''} onChange={(v) => patch({ bills: plan.bills.map((x) => (x.id === b.id ? { ...x, amount: v === '' ? 0 : v } : x)) })} />
            </Card>
          ))}
          <Btn variant="paper" className="w-full" onClick={() => patch({ bills: [...plan.bills, { id: uid(), name: '', amount: 0 }] })}><Plus size={18} strokeWidth={3} /> Tambah tagihan</Btn>
          {showActual && <p className="text-xs font-bold text-ink-soft ml-1">Tagihan terbayar bulan ini: {m(actual.byCat[BILL_ID] || 0)} dari rencana {m(plannedFor(plan, BILL_ID))}</p>}
        </div>
      </section>

      <section>
        <SectionTitle>Target tabungan</SectionTitle>
        <Card className="p-3 !shadow-pop-sm">
          <RupiahInput value={plan.savingsTarget || ''} onChange={(v) => patch({ savingsTarget: v === '' ? 0 : v })} />
          {showActual && (
            <div className="mt-2">
              <div className="flex justify-between text-[11px] font-extrabold mb-1"><span>Sudah ditabung {m(actual.saved)}</span><span>{plan.savingsTarget > 0 ? `${Math.round((actual.saved / plan.savingsTarget) * 100)}%` : ''}</span></div>
              <ProgressBar pct={plan.savingsTarget > 0 ? actual.saved / plan.savingsTarget : 0} color="#91A98B" />
            </div>
          )}
        </Card>
      </section>

      <Sheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah kategori budget"
        footer={<Btn className="w-full" onClick={() => { setAddOpen(false); setCatOpen(true) }}><Plus size={20} strokeWidth={3} /> Buat / kelola kategori</Btn>}
      >
        {available.length === 0 ? (
          <Empty title="Semua kategori sudah ada" text="Buat kategori baru lewat tombol di bawah." />
        ) : (
          <div className="space-y-2.5">
            {available.map((c) => (
              <button key={c.id} type="button" onClick={() => addToBudget(c.id)}
                className="w-full flex items-center gap-3 bg-paper border-2 border-ink rounded-[20px] p-2.5 shadow-pop-sm text-left active:translate-y-[2px] active:shadow-none">
                <Badge icon={c.icon} color={c.color} />
                <span className="flex-1 font-black">{c.name}</span>
                <Plus size={20} strokeWidth={3} />
              </button>
            ))}
          </div>
        )}
      </Sheet>
      <CategoryManager open={catOpen} onClose={() => setCatOpen(false)} />
    </div>
  )
}

function BudgetCard({ cat: c, plan, patch, used, showActual, monthDays, m, onRemove }) {
  const planned = Number(plan.budgets[c.id]) || 0
  const calc = plan.calc?.[c.id]
  const perDay = !!calc
  const setTotal = (v) => {
    const { [c.id]: _, ...rest } = plan.calc || {}
    patch({ budgets: { ...plan.budgets, [c.id]: v === '' ? 0 : v }, calc: rest })
  }
  const setCalc = (next) => patch({
    budgets: { ...plan.budgets, [c.id]: (Number(next.perDay) || 0) * (Number(next.days) || 0) },
    calc: { ...(plan.calc || {}), [c.id]: next },
  })
  const switchMode = (mode) => {
    if (mode === 'day' && !perDay) {
      // mulai dari total yang sudah ada: bagi rata ke jumlah hari sebulan
      const per = planned > 0 ? Math.round(planned / monthDays) : 0
      setCalc({ perDay: per, days: monthDays })
    }
    if (mode === 'total' && perDay) {
      const { [c.id]: _, ...rest } = plan.calc || {}
      patch({ calc: rest })
    }
  }
  const chips = [...new Set([monthDays, 22, 20, 10, 5])].sort((a, b) => b - a)

  return (
    <Card className="p-3 !shadow-pop-sm">
      <div className="flex items-center gap-2.5 mb-2.5"><Badge icon={c.icon} color={c.color} size={36} /><p className="font-black flex-1 truncate">{c.name}</p><IconBtn label="Hapus dari budget" onClick={onRemove} className="!w-9 !h-9 !rounded-xl"><X size={16} strokeWidth={3} /></IconBtn></div>
      <Segmented value={perDay ? 'day' : 'total'} onChange={switchMode} options={[{ value: 'total', label: 'Total sebulan' }, { value: 'day', label: 'Per hari × hari' }]} />
      <div className="mt-2.5 space-y-2.5">
        {perDay ? (
          <>
            <Field label="Nominal per hari"><RupiahInput value={calc.perDay || ''} onChange={(v) => setCalc({ ...calc, perDay: v === '' ? 0 : v })} /></Field>
            <Field label="Berapa hari?">
              <div className="flex items-center gap-2">
                <span className="font-black text-xl px-1">×</span>
                <input className="pp-input !w-24 text-center" inputMode="numeric" value={calc.days || ''} placeholder="0"
                  onChange={(e) => { const n = parseNumber(e.target.value); setCalc({ ...calc, days: n === '' ? 0 : Math.min(31, n) }) }} />
                <span className="font-extrabold text-sm">hari</span>
              </div>
            </Field>
            <div className="flex flex-wrap gap-2">
              {chips.map((d) => (
                <button key={d} type="button" onClick={() => setCalc({ ...calc, days: d })}
                  className={`pp-chip ${calc.days === d ? 'bg-butter shadow-pop-sm' : ''}`}>{d === monthDays ? `Sebulan (${d})` : `${d} hari`}</button>
              ))}
            </div>
            <div className="flex items-center justify-between bg-butter-soft border-2 border-ink rounded-2xl px-3 py-2">
              <span className="text-xs font-extrabold">{m(calc.perDay)} × {calc.days} hari</span>
              <span className="font-black">{m(planned)}</span>
            </div>
          </>
        ) : (
          <RupiahInput value={planned || ''} onChange={setTotal} />
        )}
      </div>
      {showActual && (
        <div className="mt-2.5">
          <div className="flex justify-between text-[11px] font-extrabold mb-1"><span>Terpakai {m(used)}</span><span>{planned > 0 ? `${Math.round((used / planned) * 100)}%` : 'belum ada budget'}</span></div>
          <ProgressBar pct={planned > 0 ? used / planned : 0} color={c.color} over={planned > 0 && used > planned} />
        </div>
      )}
    </Card>
  )
}
