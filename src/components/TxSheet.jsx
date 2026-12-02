import React, { useEffect, useState } from 'react'
import { Trash2, Save, ArrowRight } from 'lucide-react'
import { Sheet, Btn, Field, RupiahInput, Segmented, useConfirm, useToast } from './ui.jsx'
import { Badge } from './art.jsx'
import { useStore } from '../lib/store.jsx'
import { todayStr, uid, formatRupiah } from '../lib/format.js'
import { walletBalances } from '../lib/calc.js'

export function WalletPicker({ wallets, value, onChange, balances, exclude }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {wallets.filter((w) => w.id !== exclude).map((w) => (
        <button
          key={w.id}
          type="button"
          onClick={() => onChange(w.id)}
          className={`flex items-center gap-2 text-left rounded-2xl border-2 border-ink p-2 min-h-[52px] transition-transform active:translate-y-[2px]
            ${value === w.id ? 'bg-butter shadow-pop-sm' : 'bg-paper'}`}
        >
          <Badge icon={w.icon} color={w.color} size={34} />
          <span className="min-w-0">
            <span className="block text-[13px] font-extrabold leading-tight truncate">{w.name}</span>
            {balances && <span className="block text-[10px] font-bold text-ink-soft truncate">{formatRupiah(balances[w.id] || 0)}</span>}
          </span>
        </button>
      ))}
    </div>
  )
}

export default function TxSheet({ open, tx, onClose, defaultType = 'expense' }) {
  const { state, dispatch } = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const hidden = state.settings.hideAmounts
  const defWallet = state.wallets.find((w) => w.id === state.settings.defaultWalletId)?.id || state.wallets[0].id
  const blank = (type = 'expense') => ({
    type, amount: '', categoryId: '', name: '', date: todayStr(), note: '',
    walletId: defWallet, toWalletId: state.wallets.find((w) => w.id !== defWallet)?.id || '',
  })
  const [f, setF] = useState(blank())
  const [err, setErr] = useState({})
  const editing = !!tx

  useEffect(() => {
    if (!open) return
    setErr({})
    setF(tx ? { ...blank(tx.type), ...tx, categoryId: tx.categoryId || '', toWalletId: tx.toWalletId || '' } : blank(defaultType))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tx, defaultType])

  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setErr((e) => ({ ...e, [k]: undefined })) }
  const isIncome = f.type === 'income'
  const isTransfer = f.type === 'transfer'
  const selCat = state.categories.find((c) => c.id === f.categoryId)
  const balances = hidden ? null : walletBalances(state)
  const walletName = (id) => state.wallets.find((w) => w.id === id)?.name || ''

  const changeFrom = (id) => setF((p) => ({ ...p, walletId: id, toWalletId: p.toWalletId === id ? state.wallets.find((w) => w.id !== id)?.id || '' : p.toWalletId }))

  const save = () => {
    const e = {}
    if (!f.amount || f.amount <= 0) e.amount = 'Nominal harus lebih dari 0.'
    if (!f.date) e.date = 'Tanggal wajib diisi.'
    if (isIncome && !f.name.trim()) e.name = 'Nama pemasukan wajib diisi.'
    if (f.type === 'expense' && !f.categoryId) e.categoryId = 'Pilih kategori dulu ya.'
    if (isTransfer && (!f.toWalletId || f.toWalletId === f.walletId)) e.toWalletId = 'Pilih dompet tujuan yang berbeda.'
    setErr(e)
    if (Object.keys(e).length) return
    const data = {
      id: editing ? tx.id : uid(),
      type: f.type,
      amount: Math.round(Number(f.amount)),
      walletId: f.walletId,
      toWalletId: isTransfer ? f.toWalletId : null,
      categoryId: f.type === 'expense' ? f.categoryId : null,
      name: isIncome ? f.name.trim() : '',
      date: f.date,
      note: f.note.trim(),
    }
    dispatch({ type: editing ? 'tx/update' : 'tx/add', tx: data })
    if (!isTransfer && f.walletId !== state.settings.defaultWalletId) dispatch({ type: 'settings/set', patch: { defaultWalletId: f.walletId } })
    toast(editing ? 'Perubahan disimpan' : isTransfer ? 'Transfer tercatat' : isIncome ? 'Pemasukan tercatat' : 'Pengeluaran tercatat')
    onClose()
  }

  const del = async () => {
    const ok = await confirm({ title: 'Hapus transaksi?', message: `${formatRupiah(tx.amount)} akan dihapus dan saldo dompet dihitung ulang.` })
    if (!ok) return
    dispatch({ type: 'tx/delete', id: tx.id })
    toast('Transaksi dihapus')
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? 'Edit transaksi' : 'Catat baru'}
      footer={
        <div className="flex gap-3">
          {editing && <Btn variant="danger" onClick={del} aria-label="Hapus"><Trash2 size={20} strokeWidth={2.6} /></Btn>}
          <Btn variant={isIncome ? 'butter' : isTransfer ? 'peach' : 'primary'} className="flex-1" onClick={save}><Save size={20} strokeWidth={2.6} /> Simpan</Btn>
        </div>
      }
    >
      <div className="space-y-4">
        {!editing && (
          <Segmented
            value={f.type}
            onChange={(v) => setF({ ...f, type: v, categoryId: '' })}
            options={[{ value: 'expense', label: 'Keluar' }, { value: 'income', label: 'Masuk' }, { value: 'transfer', label: 'Transfer' }]}
          />
        )}

        {isIncome && (
          <Field label="Nama pemasukan" error={err.name}>
            <input className="pp-input" placeholder="mis. Gaji, Freelance, Bonus" value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={40} />
          </Field>
        )}

        <Field label="Nominal" error={err.amount}>
          <RupiahInput big value={f.amount} onChange={(v) => set('amount', v)} autoFocus={!editing} />
        </Field>

        {isTransfer ? (
          <>
            <Field label="Dari dompet"><WalletPicker wallets={state.wallets} value={f.walletId} onChange={changeFrom} balances={balances} /></Field>
            <div className="flex justify-center -my-1"><span className="w-9 h-9 rounded-full border-2 border-ink bg-peach flex items-center justify-center rotate-90"><ArrowRight size={18} strokeWidth={3} /></span></div>
            <Field label="Ke dompet" error={err.toWalletId}>
              <WalletPicker wallets={state.wallets} value={f.toWalletId} onChange={(id) => set('toWalletId', id)} balances={balances} exclude={f.walletId} />
            </Field>
            <p className="text-xs font-bold text-ink-soft -mt-1 ml-1">Transfer hanya memindahkan uang antar dompet — tidak dihitung sebagai pemasukan atau pengeluaran.</p>
          </>
        ) : (
          <Field label={isIncome ? 'Masuk ke dompet' : 'Bayar dari dompet'}>
            <WalletPicker wallets={state.wallets} value={f.walletId} onChange={(id) => set('walletId', id)} balances={balances} />
          </Field>
        )}

        {f.type === 'expense' && (
          <Field label="Kategori" error={err.categoryId}>
            <div className="grid grid-cols-2 gap-2">
              {state.categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => set('categoryId', c.id)}
                  className={`flex items-center gap-2 text-left rounded-2xl border-2 border-ink p-2 min-h-[52px] transition-transform active:translate-y-[2px]
                    ${f.categoryId === c.id ? 'bg-butter shadow-pop-sm' : 'bg-paper'}`}
                >
                  <Badge icon={c.icon} color={c.color} size={34} />
                  <span className="text-[13px] font-extrabold leading-tight">{c.name}</span>
                </button>
              ))}
            </div>
            {selCat?.kind === 'saving' && (
              <span className="block text-xs font-bold text-ink-soft mt-2 ml-1">🐷 Dicatat sebagai tabungan — bukan pengeluaran, tapi tetap mengurangi uang yang bisa dipakai.</span>
            )}
          </Field>
        )}

        <Field label="Tanggal" error={err.date}>
          <input type="date" className="pp-input" value={f.date} onChange={(e) => set('date', e.target.value)} />
        </Field>

        <Field label="Catatan (opsional)">
          <input className="pp-input" placeholder={isTransfer ? `mis. top up ${walletName(f.toWalletId) || 'OVO'}` : 'mis. makan siang bareng tim'} value={f.note} onChange={(e) => set('note', e.target.value)} maxLength={80} />
        </Field>
      </div>
    </Sheet>
  )
}
