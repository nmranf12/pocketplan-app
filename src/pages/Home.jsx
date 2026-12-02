import React, { useMemo, useState } from 'react'
import { Eye, EyeOff, Settings2, Download, CalendarClock, Plus, Target, ShieldCheck, CheckCircle2, ArrowLeftRight } from 'lucide-react'
import { Card, Btn, IconBtn, ProgressBar, SectionTitle, Empty, useToast } from '../components/ui.jsx'
import { Cat, Badge, Coin, Icon } from '../components/art.jsx'
import { QuickAddManager, BillManager, WalletManager } from '../components/Managers.jsx'
import { useMoney } from '../components/TxRow.jsx'
import { useStore, newTx } from '../lib/store.jsx'
import { homeStats, walletBalances } from '../lib/calc.js'
import { exportBackup, daysSince } from '../lib/backup.js'
import { todayStr, monthLabel, formatDateShort, formatDateTime } from '../lib/format.js'
import { BILL_ID } from '../lib/defaults.js'

function greeting(name) {
  const h = new Date().getHours()
  const part = h < 11 ? 'Pagi' : h < 15 ? 'Siang' : h < 18 ? 'Sore' : 'Malam'
  return `${part}, ${name || 'Kamu'}!`
}

export default function Home({ go, onTransfer }) {
  const { state, dispatch } = useStore()
  const toast = useToast()
  const m = useMoney()
  const [qaOpen, setQaOpen] = useState(false)
  const [billOpen, setBillOpen] = useState(false)
  const [walletOpen, setWalletOpen] = useState(false)
  const today = todayStr()
  const h = useMemo(() => homeStats(state, today), [state, today])
  const hidden = state.settings.hideAmounts
  const balances = useMemo(() => walletBalances(state), [state])
  const totalWallets = state.wallets.reduce((a, w) => a + (balances[w.id] || 0), 0)
  const defW = state.settings.defaultWalletId
  const hasData = state.transactions.length > 0

  const quick = (q) => {
    const tx = newTx({ type: 'expense', amount: q.amount, categoryId: q.categoryId, walletId: state.wallets.some((w) => w.id === q.walletId) ? q.walletId : defW, date: todayStr(), note: q.name })
    dispatch({ type: 'tx/add', tx })
    toast(`${q.name} · ${m(q.amount)} tercatat`, { label: 'Batal', onClick: () => dispatch({ type: 'tx/delete', id: tx.id }) })
  }

  const payBill = (b) => {
    const tx = newTx({ type: 'expense', amount: b.amount, categoryId: BILL_ID, walletId: state.wallets.some((w) => w.id === b.walletId) ? b.walletId : defW, date: todayStr(), note: b.name })
    dispatch({ type: 'bill/pay', tx, billId: b.id, ym: b.ym })
    toast(`${b.name} dibayar`, { label: 'Batal', onClick: () => dispatch({ type: 'tx/delete', id: tx.id }) })
  }

  const since = daysSince(state.settings.lastBackup)
  const overdue = hasData && (since === null || since >= state.settings.backupEveryDays)
  const doBackup = () => { const now = exportBackup(state); dispatch({ type: 'settings/set', patch: { lastBackup: now } }); toast('File backup diunduh') }

  const catSummary = state.categories
    .map((c) => ({ ...c, total: h.byCat[c.id] || 0 }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)

  const over = h.usedPct > 1

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-center gap-3 pt-2">
        <Cat size={68} className="anim-bob -ml-1" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-extrabold text-ink-soft">{greeting(state.settings.name)}</p>
          <h1 className="text-[26px] leading-7 font-black">Uangmu hari ini</h1>
        </div>
        <IconBtn label={hidden ? 'Tampilkan nominal' : 'Sembunyikan nominal'} onClick={() => dispatch({ type: 'settings/set', patch: { hideAmounts: !hidden } })}>
          {hidden ? <EyeOff size={21} strokeWidth={2.5} /> : <Eye size={21} strokeWidth={2.5} />}
        </IconBtn>
      </header>

      {/* Balance card */}
      <Card color="#91A98B" className="p-5 relative overflow-hidden">
        <Coin size={56} className="absolute -right-2 -top-2 rotate-12 opacity-90" />
        <p className="text-sm font-extrabold pr-12 leading-tight">Sisa uang yang bisa dipakai<br /><span className="text-ink/70">{monthLabel(h.ym)}</span></p>
        <p className={`text-[34px] leading-tight font-black mt-1 ${h.free < 0 ? 'text-[#7A2E24]' : ''}`}>{m(h.free)}</p>
        {h.free < 0 && <p className="text-xs font-extrabold mt-0.5">Waduh, melebihi dana yang tersedia bulan ini.</p>}

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <Stat label="Pemasukan" value={m(h.income)} />
          <Stat label="Pengeluaran" value={m(h.spent)} />
          <Stat label="Sudah ditabung" value={m(h.saved)} />
          <Stat label="Disisihkan" value={m(h.allocated)} sub="tagihan + target nabung" />
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-xs font-extrabold mb-1.5">
            <span>{h.usedLabel ? `Terpakai ${Math.round(h.usedPct * 100)}% ${h.usedLabel}` : 'Belum ada anggaran / pemasukan'}</span>
            {over && <span>melebihi!</span>}
          </div>
          <ProgressBar pct={h.usedPct} color="#F5D982" over={over} />
        </div>
        <button onClick={() => go('report', { tab: 'plan' })} className="mt-3 text-sm font-black underline underline-offset-4 decoration-2 min-h-[36px]">Atur budget & rencana →</button>
      </Card>

      {/* Daily allowance */}
      <Card color="#F5D982" className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold flex items-center gap-1.5"><Target size={16} strokeWidth={2.8} /> Jatah harian</p>
            <p className="text-[30px] leading-tight font-black">{m(h.allowance)}</p>
          </div>
          <div className="bg-paper border-2 border-ink rounded-2xl px-3 py-2 text-center">
            <p className="text-2xl font-black leading-none">{h.daysLeft}</p>
            <p className="text-[11px] font-extrabold">hari lagi</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 mt-3">
          <Stat label="Dipakai hari ini" value={m(h.spentToday)} />
          <Stat label={h.todayLeft < 0 ? 'Lewat dari jatah' : 'Sisa jatah hari ini'} value={m(Math.abs(h.todayLeft))} warn={h.todayLeft < 0} />
        </div>
        <p className="text-xs font-bold mt-3 flex items-center gap-1.5"><CalendarClock size={14} strokeWidth={2.8} />
          Gajian berikutnya {formatDateShort(`${h.payday.getFullYear()}-${String(h.payday.getMonth() + 1).padStart(2, '0')}-${String(h.payday.getDate()).padStart(2, '0')}`)} (tgl {state.settings.paydayDay}) — ubah di Akun
        </p>
        {h.income === 0 && <p className="text-xs font-extrabold mt-1.5">Catat pemasukan dulu supaya jatah harian bisa dihitung ✨</p>}
      </Card>

      {/* Wallets */}
      <section>
        <SectionTitle right={<div className="flex gap-2"><Btn variant="peach" small onClick={onTransfer}><ArrowLeftRight size={16} strokeWidth={2.8} /> Pindah</Btn><Btn variant="paper" small onClick={() => setWalletOpen(true)}><Settings2 size={16} strokeWidth={2.8} /> Atur</Btn></div>}>Dompetku</SectionTitle>
        <Card className="p-3 !shadow-pop-sm mb-3 flex items-center justify-between">
          <p className="text-sm font-extrabold">Total semua dompet</p>
          <p className="font-black text-lg">{m(totalWallets)}</p>
        </Card>
        <div className="flex gap-3 overflow-x-auto hide-scroll -mx-4 px-4 pb-3 pt-1 snap-x">
          {state.wallets.map((w) => (
            <div key={w.id} className="snap-start shrink-0 min-w-[168px] border-[2.5px] border-ink rounded-[24px] p-3 shadow-pop-sm" style={{ background: w.color }}>
              <div className="flex items-center gap-2"><span className="w-8 h-8 rounded-xl border-2 border-ink bg-paper flex items-center justify-center"><Icon name={w.icon} size={17} /></span><p className="font-black text-sm whitespace-nowrap">{w.name}</p></div>
              <p className={`font-black text-lg mt-2 whitespace-nowrap ${(balances[w.id] || 0) < 0 ? 'text-[#7A2E24]' : ''}`}>{m(balances[w.id] || 0)}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] font-bold text-ink-soft px-1">Saldo dompet = saldo awal + semua pemasukan − pengeluaran ± transfer. Tidak sama dengan "sisa uang bisa dipakai" di atas, yang hanya menghitung bulan ini.</p>
      </section>

      {/* Quick add */}
      <section>
        <SectionTitle right={<Btn variant="paper" small onClick={() => setQaOpen(true)}><Settings2 size={16} strokeWidth={2.8} /> Atur</Btn>}>Catat cepat</SectionTitle>
        {state.quickAdds.length === 0 ? (
          <Card className="p-2"><Empty title="Belum ada catat cepat" text="Tambah transaksi favoritmu biar sekali tap." action={<Btn small onClick={() => setQaOpen(true)}><Plus size={16} strokeWidth={3} /> Tambah</Btn>} /></Card>
        ) : (
          <div className="flex gap-3 overflow-x-auto hide-scroll -mx-4 px-4 pb-3 pt-1 snap-x">
            {state.quickAdds.map((q) => (
              <button key={q.id} onClick={() => quick(q)}
                className="snap-start shrink-0 w-[118px] bg-paper border-[2.5px] border-ink rounded-[24px] p-3 text-left shadow-pop-sm active:translate-x-[2px] active:translate-y-[3px] active:shadow-none transition-transform">
                <Badge icon={q.icon} color={state.categories.find((c) => c.id === q.categoryId)?.color} size={42} />
                <p className="font-black text-sm mt-2 leading-tight truncate">{q.name}</p>
                <p className="text-xs font-extrabold text-ink-soft">{m(q.amount)}</p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Backup reminder */}
      <Card color={overdue ? '#F9DDD3' : '#FFFCF7'} className="p-4 flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl border-2 border-ink bg-sage-soft flex items-center justify-center shrink-0"><ShieldCheck size={22} strokeWidth={2.5} /></div>
        <div className="flex-1 min-w-0">
          <p className="font-black leading-tight">{overdue ? 'Saatnya backup data!' : 'Data kamu aman'}</p>
          <p className="text-xs font-bold text-ink-soft">
            {state.settings.lastBackup ? `Backup terakhir: ${formatDateTime(state.settings.lastBackup)}` : hasData ? 'Kamu belum pernah backup. Data hanya ada di HP ini.' : 'Data tersimpan di HP ini. Backup setelah ada catatan.'}
          </p>
        </div>
        {hasData && <Btn variant={overdue ? 'peach' : 'paper'} small onClick={doBackup}><Download size={16} strokeWidth={2.8} /> Backup</Btn>}
      </Card>

      {/* Upcoming bills */}
      <section>
        <SectionTitle right={<Btn variant="paper" small onClick={() => setBillOpen(true)}><Settings2 size={16} strokeWidth={2.8} /> Atur</Btn>}>Tagihan mendatang</SectionTitle>
        {h.rb.list.length === 0 ? (
          <Card className="p-4 flex items-center gap-3">
            <CheckCircle2 className="text-sage shrink-0" size={26} strokeWidth={2.6} />
            <p className="text-sm font-bold flex-1">{state.bills.length ? 'Semua tagihan bulan ini sudah beres 🎉' : 'Belum ada tagihan. Tambahkan biar tidak lupa.'}</p>
            {!state.bills.length && <Btn small onClick={() => setBillOpen(true)}><Plus size={16} strokeWidth={3} /></Btn>}
          </Card>
        ) : (
          <div className="space-y-2.5">
            {h.rb.list.map((b) => {
              const late = b.due < new Date(new Date().setHours(0, 0, 0, 0))
              return (
                <Card key={b.id + b.ym} className="p-3 flex items-center gap-3 !shadow-pop-sm">
                  <Badge icon="receipt" color={late ? '#F3B7A6' : '#D9B99B'} />
                  <div className="flex-1 min-w-0">
                    <p className="font-black truncate">{b.name}</p>
                    <p className="text-xs font-bold text-ink-soft">{m(b.amount)} · {late ? 'lewat jatuh tempo ' : 'jatuh tempo '}{b.due.getDate()} {monthLabel(b.ym).split(' ')[0]}</p>
                  </div>
                  <Btn small variant="primary" onClick={() => payBill(b)}>Bayar</Btn>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      {/* Expense summary */}
      <section>
        <SectionTitle>Pengeluaran {monthLabel(h.ym).split(' ')[0]}</SectionTitle>
        {catSummary.length === 0 ? (
          <Card><Empty title="Belum ada pengeluaran" text="Tap + di bawah atau salah satu catat cepat untuk mulai mencatat." /></Card>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {catSummary.map((c) => (
              <div key={c.id} className="border-2 border-ink rounded-[22px] p-3 shadow-pop-sm" style={{ background: c.color }}>
                <div className="flex items-center gap-2"><Icon name={c.icon} size={18} /><p className="text-xs font-black leading-tight truncate">{c.name}</p></div>
                <p className="font-black text-lg mt-1.5">{m(c.total)}</p>
                {c.kind === 'saving' && <p className="text-[10px] font-extrabold">ditabung · bukan pengeluaran</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      <QuickAddManager open={qaOpen} onClose={() => setQaOpen(false)} />
      <BillManager open={billOpen} onClose={() => setBillOpen(false)} />
      <WalletManager open={walletOpen} onClose={() => setWalletOpen(false)} />
    </div>
  )
}

function Stat({ label, value, sub, warn }) {
  return (
    <div className={`border-2 border-ink rounded-2xl px-3 py-2 ${warn ? 'bg-peach' : 'bg-paper'}`}>
      <p className="text-[11px] font-extrabold text-ink-soft leading-tight">{label}</p>
      <p className="font-black text-[15px] truncate">{value}</p>
      {sub && <p className="text-[10px] font-bold text-ink-soft leading-tight">{sub}</p>}
    </div>
  )
}
