import React, { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { MonthPicker, Card, Empty, Btn } from '../components/ui.jsx'
import TxRow, { useMoney } from '../components/TxRow.jsx'
import { useStore } from '../lib/store.jsx'
import { summarize } from '../lib/calc.js'
import { currentYm, formatDateLong } from '../lib/format.js'

export default function History({ ym, setYm, onEdit, onAdd }) {
  const { state } = useStore()
  const m = useMoney()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [wal, setWal] = useState('all')

  const sum = useMemo(() => summarize(state, ym), [state, ym])
  const monthTx = useMemo(() => state.transactions.filter((t) => t.date.startsWith(ym)), [state.transactions, ym])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return monthTx
      .filter((t) => (cat === 'all' ? true : cat === 'income' ? t.type === 'income' : cat === 'transfer' ? t.type === 'transfer' : t.categoryId === cat))
      .filter((t) => wal === 'all' || t.walletId === wal || t.toWalletId === wal)
      .filter((t) => {
        if (!needle) return true
        const c = state.categories.find((x) => x.id === t.categoryId)
        const w = state.wallets.find((x) => x.id === t.walletId)
        return [t.name, t.note, c?.name, w?.name, String(t.amount)].some((s) => s && String(s).toLowerCase().includes(needle))
      })
      .sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1))
  }, [monthTx, q, cat, wal, state.categories, state.wallets])

  const groups = useMemo(() => {
    const g = []
    for (const t of filtered) {
      const last = g[g.length - 1]
      if (last && last.date === t.date) last.items.push(t)
      else g.push({ date: t.date, items: [t] })
    }
    return g
  }, [filtered])

  const filtering = q.trim() || cat !== 'all' || wal !== 'all'

  return (
    <div className="space-y-4">
      <h1 className="text-[26px] font-black pt-2">Riwayat</h1>
      <MonthPicker ym={ym} onChange={setYm} />

      <div className="grid grid-cols-3 gap-2.5">
        <Mini label="Masuk" value={m(sum.income)} bg="#C9D6C5" />
        <Mini label="Keluar" value={m(sum.spent)} bg="#F9DDD3" />
        <Mini label="Tabungan" value={m(sum.saved)} bg="#FAEBB9" />
      </div>

      <div className="relative">
        <Search size={18} strokeWidth={2.6} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input className="pp-input !pl-11 !pr-11" placeholder="Cari catatan, kategori, nominal…" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button aria-label="Hapus pencarian" onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center"><X size={18} strokeWidth={2.8} /></button>}
      </div>

      <div className="flex gap-2 overflow-x-auto hide-scroll -mx-4 px-4 pb-1">
        <Chip active={cat === 'all'} onClick={() => setCat('all')}>Semua</Chip>
        <Chip active={cat === 'income'} onClick={() => setCat('income')}>Pemasukan</Chip>
        <Chip active={cat === 'transfer'} onClick={() => setCat('transfer')}>Transfer</Chip>
        {state.categories.map((c) => <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)} color={c.color}>{c.name}</Chip>)}
      </div>

      <div className="flex gap-2 overflow-x-auto hide-scroll -mx-4 px-4 pb-1">
        <Chip active={wal === 'all'} onClick={() => setWal('all')}>Semua dompet</Chip>
        {state.wallets.map((w) => <Chip key={w.id} active={wal === w.id} onClick={() => setWal(w.id)} color={w.color}>{w.name}</Chip>)}
      </div>

      {groups.length === 0 ? (
        <Card>
          {filtering ? (
            <Empty title="Tidak ketemu" text="Coba ubah kata kunci atau filter kategorinya." action={<Btn small variant="paper" onClick={() => { setQ(''); setCat('all'); setWal('all') }}>Reset filter</Btn>} />
          ) : (
            <Empty title="Belum ada transaksi" text={ym === currentYm() ? 'Bulan ini masih kosong. Yuk catat yang pertama!' : 'Tidak ada catatan di bulan ini.'} action={<Btn small onClick={onAdd}>+ Catat sekarang</Btn>} />
          )}
        </Card>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.date}>
              <p className="text-sm font-black text-ink-soft mb-2 ml-1">{formatDateLong(g.date)}</p>
              <div className="space-y-2.5">{g.items.map((t) => <TxRow key={t.id} tx={t} onEdit={onEdit} />)}</div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

function Mini({ label, value, bg }) {
  return (
    <div className="border-2 border-ink rounded-2xl px-3 py-2 shadow-pop-sm" style={{ background: bg }}>
      <p className="text-[11px] font-extrabold">{label}</p>
      <p className="font-black text-sm truncate">{value}</p>
    </div>
  )
}

function Chip({ active, onClick, children, color }) {
  return (
    <button onClick={onClick} className={`pp-chip shrink-0 ${active ? 'shadow-pop-sm' : ''}`} style={{ background: active ? color || '#91A98B' : undefined }}>
      {children}
    </button>
  )
}
