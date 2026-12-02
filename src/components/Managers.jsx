import React, { useState } from 'react'
import { Plus, Pencil, Trash2, Save, ArrowLeft } from 'lucide-react'
import { Sheet, Btn, Field, RupiahInput, IconBtn, Empty, useConfirm, useToast } from './ui.jsx'
import { Badge, ICONS, Icon } from './art.jsx'
import { useStore } from '../lib/store.jsx'
import { useMoney } from './TxRow.jsx'
import { walletBalances } from '../lib/calc.js'
import { uid } from '../lib/format.js'
import { PALETTE, SAVING_ID, SYSTEM_IDS } from '../lib/defaults.js'

function IconPicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {Object.keys(ICONS).map((k) => (
        <button key={k} type="button" aria-label={k} onClick={() => onChange(k)}
          className={`h-11 rounded-xl border-2 border-ink flex items-center justify-center ${value === k ? 'bg-butter shadow-pop-sm' : 'bg-paper'}`}>
          <Icon name={k} size={20} />
        </button>
      ))}
    </div>
  )
}

function ColorPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {PALETTE.map((c) => (
        <button key={c} type="button" aria-label={c} onClick={() => onChange(c)}
          className={`w-10 h-10 rounded-full border-2 border-ink ${value === c ? 'ring-4 ring-ink/25 scale-110' : ''}`} style={{ background: c }} />
      ))}
    </div>
  )
}

// Kerangka generik: daftar + form edit di sheet yang sama
function ListEditor({ open, onClose, title, items, renderItem, blank, renderForm, validate, onSave, onDelete, canDelete = () => true, emptyText, addLabel }) {
  const confirm = useConfirm()
  const toast = useToast()
  const [draft, setDraft] = useState(null)
  const [err, setErr] = useState({})

  const close = () => { setDraft(null); setErr({}); onClose() }
  const save = () => {
    const e = validate(draft)
    setErr(e)
    if (Object.keys(e).length) return
    onSave(draft)
    toast('Tersimpan')
    setDraft(null)
  }
  const del = async (it) => {
    const ok = await confirm(onDelete.confirm(it))
    if (ok) { onDelete.run(it); toast('Dihapus'); setDraft(null) }
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={draft ? (draft._new ? `Tambah ${addLabel}` : `Edit ${addLabel}`) : title}
      footer={
        draft ? (
          <div className="flex gap-3">
            <Btn variant="paper" onClick={() => setDraft(null)}><ArrowLeft size={20} strokeWidth={2.6} /></Btn>
            {!draft._new && canDelete(draft) && <Btn variant="danger" onClick={() => del(draft)}><Trash2 size={20} strokeWidth={2.6} /></Btn>}
            <Btn className="flex-1" onClick={save}><Save size={20} strokeWidth={2.6} /> Simpan</Btn>
          </div>
        ) : (
          <Btn className="w-full" onClick={() => { setErr({}); setDraft({ ...blank(), _new: true }) }}><Plus size={20} strokeWidth={3} /> Tambah {addLabel}</Btn>
        )
      }
    >
      {draft ? (
        <div className="space-y-4">{renderForm(draft, (p) => { setDraft({ ...draft, ...p }); setErr({}) }, err)}</div>
      ) : items.length === 0 ? (
        <Empty title="Belum ada" text={emptyText} />
      ) : (
        <div className="space-y-2.5">
          {items.map((it) => (
            <button key={it.id} type="button" onClick={() => { setErr({}); setDraft({ ...it }) }}
              className="w-full flex items-center gap-3 bg-paper border-2 border-ink rounded-[20px] p-2.5 shadow-pop-sm text-left active:translate-y-[2px] active:shadow-none">
              {renderItem(it)}
              <Pencil size={18} strokeWidth={2.4} className="text-ink-soft mr-1" />
            </button>
          ))}
        </div>
      )}
    </Sheet>
  )
}

function WalletSelect({ value, onChange, wallets }) {
  return (
    <Field label="Dompet">
      <select className="pp-input" value={value} onChange={(e) => onChange(e.target.value)}>
        {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
    </Field>
  )
}

export function QuickAddManager({ open, onClose }) {
  const { state, dispatch } = useStore()
  const m = useMoney()
  return (
    <ListEditor
      open={open} onClose={onClose} title="Atur catat cepat" addLabel="catat cepat"
      emptyText="Tambahkan transaksi yang sering kamu lakukan biar sekali tap langsung tercatat."
      items={state.quickAdds}
      blank={() => ({ id: uid(), name: '', amount: '', categoryId: 'makan', walletId: state.settings.defaultWalletId, icon: 'utensils' })}
      validate={(d) => ({
        ...(!d.name.trim() && { name: 'Nama wajib diisi.' }),
        ...(!d.amount || d.amount <= 0 ? { amount: 'Nominal harus lebih dari 0.' } : {}),
      })}
      onSave={({ _new, ...q }) => dispatch({ type: _new ? 'qa/add' : 'qa/update', qa: { ...q, name: q.name.trim(), amount: Number(q.amount) } })}
      onDelete={{ confirm: (q) => ({ title: 'Hapus catat cepat?', message: `"${q.name}" akan dihapus dari daftar.` }), run: (q) => dispatch({ type: 'qa/delete', id: q.id }) }}
      renderItem={(q) => (<>
        <Badge icon={q.icon} color={state.categories.find((c) => c.id === q.categoryId)?.color} />
        <div className="flex-1 min-w-0"><p className="font-black truncate">{q.name}</p><p className="text-xs font-bold text-ink-soft">{m(q.amount)}</p></div>
      </>)}
      renderForm={(d, set, err) => (<>
        <Field label="Nama" error={err.name}><input className="pp-input" value={d.name} maxLength={20} placeholder="mis. Makan siang" onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Nominal default" error={err.amount}><RupiahInput value={d.amount} onChange={(v) => set({ amount: v })} /></Field>
        <Field label="Kategori">
          <select className="pp-input" value={d.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
            {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <WalletSelect value={d.walletId} onChange={(walletId) => set({ walletId })} wallets={state.wallets} />
        <Field label="Ikon"><IconPicker value={d.icon} onChange={(icon) => set({ icon })} /></Field>
      </>)}
    />
  )
}

export function BillManager({ open, onClose }) {
  const { state, dispatch } = useStore()
  const m = useMoney()
  return (
    <ListEditor
      open={open} onClose={onClose} title="Atur tagihan" addLabel="tagihan"
      emptyText="Catat tagihan rutin (wifi, cicilan, kos) supaya selalu diingatkan dan disisihkan dari jatah harian."
      items={[...state.bills].sort((a, b) => a.dueDay - b.dueDay)}
      blank={() => ({ id: uid(), name: '', amount: '', dueDay: 1, walletId: state.settings.defaultWalletId, paid: {} })}
      validate={(d) => ({
        ...(!d.name.trim() && { name: 'Nama wajib diisi.' }),
        ...(!d.amount || d.amount <= 0 ? { amount: 'Nominal harus lebih dari 0.' } : {}),
        ...(!(d.dueDay >= 1 && d.dueDay <= 31) && { dueDay: 'Tanggal 1–31.' }),
      })}
      onSave={({ _new, ...b }) => dispatch({ type: _new ? 'bill/add' : 'bill/update', bill: { ...b, name: b.name.trim(), amount: Number(b.amount), dueDay: Number(b.dueDay) } })}
      onDelete={{ confirm: (b) => ({ title: 'Hapus tagihan?', message: `"${b.name}" tidak akan diingatkan lagi. Transaksi yang sudah tercatat tetap aman.` }), run: (b) => dispatch({ type: 'bill/delete', id: b.id }) }}
      renderItem={(b) => (<>
        <Badge icon="receipt" color="#D9B99B" />
        <div className="flex-1 min-w-0"><p className="font-black truncate">{b.name}</p><p className="text-xs font-bold text-ink-soft">{m(b.amount)} · tiap tgl {b.dueDay}</p></div>
      </>)}
      renderForm={(d, set, err) => (<>
        <Field label="Nama tagihan" error={err.name}><input className="pp-input" value={d.name} maxLength={30} placeholder="mis. Wifi, Cicilan HP" onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Nominal" error={err.amount}><RupiahInput value={d.amount} onChange={(v) => set({ amount: v })} /></Field>
        <Field label="Jatuh tempo tiap tanggal" error={err.dueDay} hint="Bulan pendek otomatis memakai tanggal terakhir.">
          <input className="pp-input" type="number" inputMode="numeric" min={1} max={31} value={d.dueDay} onChange={(e) => set({ dueDay: e.target.value === '' ? '' : Number(e.target.value) })} />
        </Field>
        <WalletSelect value={d.walletId} onChange={(walletId) => set({ walletId })} wallets={state.wallets} />
      </>)}
    />
  )
}

export function CategoryManager({ open, onClose }) {
  const { state, dispatch } = useStore()
  return (
    <ListEditor
      open={open} onClose={onClose} title="Atur kategori" addLabel="kategori"
      emptyText=""
      items={state.categories}
      blank={() => ({ id: 'c-' + uid().slice(0, 8), name: '', icon: 'sparkles', color: PALETTE[3], kind: 'expense', builtin: false })}
      validate={(d) => ({
        ...(!d.name.trim() && { name: 'Nama wajib diisi.' }),
        ...(state.categories.some((c) => c.id !== d.id && c.name.toLowerCase() === d.name.trim().toLowerCase()) && { name: 'Nama kategori sudah ada.' }),
      })}
      onSave={({ _new, ...c }) => dispatch({ type: _new ? 'cat/add' : 'cat/update', cat: { ...c, name: c.name.trim() } })}
      canDelete={(c) => !SYSTEM_IDS.includes(c.id)}
      onDelete={{ confirm: (c) => ({ title: 'Hapus kategori?', message: `Transaksi "${c.name}" akan dipindahkan ke kategori Lainnya.` }), run: (c) => dispatch({ type: 'cat/delete', id: c.id }) }}
      renderItem={(c) => (<>
        <Badge icon={c.icon} color={c.color} />
        <div className="flex-1 min-w-0"><p className="font-black truncate">{c.name}</p>
          <p className="text-xs font-bold text-ink-soft">{c.id === SAVING_ID ? 'Alokasi tabungan · tidak bisa dihapus' : SYSTEM_IDS.includes(c.id) ? 'Kategori sistem · tidak bisa dihapus' : c.builtin ? 'Bawaan' : 'Buatanmu'}</p></div>
      </>)}
      renderForm={(d, set, err) => (<>
        <Field label="Nama kategori" error={err.name}><input className="pp-input" value={d.name} maxLength={30} placeholder="mis. Skincare" onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Ikon"><IconPicker value={d.icon} onChange={(icon) => set({ icon })} /></Field>
        <Field label="Warna"><ColorPicker value={d.color} onChange={(color) => set({ color })} /></Field>
        {SYSTEM_IDS.includes(d.id) && <p className="text-xs font-bold text-ink-soft">Kategori ini dipakai sistem (tabungan, tagihan, atau penampung lainnya) jadi tidak bisa dihapus, tapi nama, ikon, dan warnanya boleh diubah.</p>}
      </>)}
    />
  )
}

export function WalletManager({ open, onClose }) {
  const { state, dispatch } = useStore()
  const m = useMoney()
  const bal = walletBalances(state)
  return (
    <ListEditor
      open={open} onClose={onClose} title="Atur dompet" addLabel="dompet"
      emptyText=""
      items={state.wallets}
      blank={() => ({ id: 'w-' + uid().slice(0, 8), name: '', icon: 'wallet', color: PALETTE[3], initial: '' })}
      validate={(d) => ({
        ...(!d.name.trim() && { name: 'Nama dompet wajib diisi.' }),
        ...(state.wallets.some((w) => w.id !== d.id && w.name.toLowerCase() === d.name.trim().toLowerCase()) && { name: 'Nama dompet sudah ada.' }),
      })}
      onSave={({ _new, ...w }) => dispatch({ type: _new ? 'wallet/add' : 'wallet/update', wallet: { ...w, name: w.name.trim(), initial: Number(w.initial) || 0 } })}
      canDelete={() => state.wallets.length > 1}
      onDelete={{
        confirm: (w) => ({ title: 'Hapus dompet?', message: `Transaksi di "${w.name}" dipindahkan ke dompet pertama. Transfer yang jadi satu dompet akan dihapus.` }),
        run: (w) => dispatch({ type: 'wallet/delete', id: w.id }),
      }}
      renderItem={(w) => (<>
        <Badge icon={w.icon} color={w.color} />
        <div className="flex-1 min-w-0"><p className="font-black truncate">{w.name}</p><p className="text-xs font-bold text-ink-soft">Saldo {m(bal[w.id] || 0)}</p></div>
      </>)}
      renderForm={(d, set, err) => (<>
        <Field label="Nama dompet" error={err.name}><input className="pp-input" value={d.name} maxLength={20} placeholder="mis. ShopeePay, BCA, Celengan" onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Saldo awal" hint="Isi dengan uang yang sudah ada di dompet ini sebelum mulai mencatat. Saldo selanjutnya dihitung otomatis dari transaksi.">
          <RupiahInput value={d.initial} onChange={(v) => set({ initial: v })} />
        </Field>
        <Field label="Ikon"><IconPicker value={d.icon} onChange={(icon) => set({ icon })} /></Field>
        <Field label="Warna"><ColorPicker value={d.color} onChange={(color) => set({ color })} /></Field>
      </>)}
    />
  )
}
