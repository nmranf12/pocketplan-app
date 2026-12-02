import React, { useEffect, useState } from 'react'
import { Trash2, Save } from 'lucide-react'
import { Sheet, Btn, Field, RupiahInput, Segmented, useConfirm, useToast } from './ui.jsx'
import { Badge } from './art.jsx'
import { useStore } from '../lib/store.jsx'
import { todayStr, uid, formatRupiah } from '../lib/format.js'
import { OTHER_ID } from '../lib/defaults.js'

const blank = (type = 'expense') => ({ type, amount: '', categoryId: '', name: '', date: todayStr(), note: '' })

export default function TxSheet({ open, tx, onClose, defaultType = 'expense' }) {
  const { state, dispatch } = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const [f, setF] = useState(blank())
  const [err, setErr] = useState({})
  const editing = !!tx

  useEffect(() => {
    if (!open) return
    setErr({})
    setF(tx ? { ...blank(tx.type), ...tx, categoryId: tx.categoryId || '' } : blank(defaultType))
  }, [open, tx, defaultType])

  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setErr((e) => ({ ...e, [k]: undefined })) }
  const isIncome = f.type === 'income'
  const selCat = state.categories.find((c) => c.id === f.categoryId)

  const save = () => {
    const e = {}
    if (!f.amount || f.amount <= 0) e.amount = 'Nominal harus lebih dari 0.'
    if (!f.date) e.date = 'Tanggal wajib diisi.'
    if (isIncome && !f.name.trim()) e.name = 'Nama pemasukan wajib diisi.'
    if (!isIncome && !f.categoryId) e.categoryId = 'Pilih kategori dulu ya.'
    setErr(e)
    if (Object.keys(e).length) return
    const data = {
      id: editing ? tx.id : uid(),
      type: f.type,
      amount: Math.round(Number(f.amount)),
      categoryId: isIncome ? null : f.categoryId,
      name: isIncome ? f.name.trim() : '',
      date: f.date,
      note: f.note.trim(),
    }
    dispatch({ type: editing ? 'tx/update' : 'tx/add', tx: data })
    toast(editing ? 'Perubahan disimpan' : isIncome ? 'Pemasukan tercatat' : 'Pengeluaran tercatat')
    onClose()
  }

  const del = async () => {
    const ok = await confirm({ title: 'Hapus transaksi?', message: `${formatRupiah(tx.amount)} akan dihapus dan saldo dihitung ulang.` })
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
          <Btn variant={isIncome ? 'butter' : 'primary'} className="flex-1" onClick={save}><Save size={20} strokeWidth={2.6} /> Simpan</Btn>
        </div>
      }
    >
      <div className="space-y-4">
        {!editing && (
          <Segmented
            value={f.type}
            onChange={(v) => setF({ ...f, type: v, categoryId: '' })}
            options={[{ value: 'expense', label: 'Pengeluaran' }, { value: 'income', label: 'Pemasukan' }]}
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

        {!isIncome && (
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
          <input className="pp-input" placeholder="mis. makan siang bareng tim" value={f.note} onChange={(e) => set('note', e.target.value)} maxLength={80} />
        </Field>
      </div>
    </Sheet>
  )
}

export { OTHER_ID }
