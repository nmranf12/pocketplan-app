import React from 'react'
import { Trash2 } from 'lucide-react'
import { Badge } from './art.jsx'
import { useStore } from '../lib/store.jsx'
import { useConfirm, useToast } from './ui.jsx'
import { formatRupiah, formatDateShort } from '../lib/format.js'

export function useMoney() {
  const { state } = useStore()
  const hidden = state.settings.hideAmounts
  return (n, o = {}) => formatRupiah(n, { hidden, ...o })
}

export default function TxRow({ tx, onEdit, showDate = false }) {
  const { state, dispatch } = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const m = useMoney()
  const cat = state.categories.find((c) => c.id === tx.categoryId)
  const wallet = state.wallets.find((w) => w.id === tx.walletId)
  const toWallet = state.wallets.find((w) => w.id === tx.toWalletId)
  const income = tx.type === 'income'
  const transfer = tx.type === 'transfer'
  const saving = cat?.kind === 'saving'
  const title = transfer ? 'Transfer' : income ? tx.name || 'Pemasukan' : cat?.name || 'Lainnya'
  const sub = transfer
    ? `${wallet?.name || '?'} → ${toWallet?.name || '?'}`
    : [wallet?.name, tx.note || (income ? 'Pemasukan' : saving ? 'Tabungan' : '')].filter(Boolean).join(' · ')
  const prefix = transfer ? '' : income ? '+' : saving ? '' : '-'

  const del = async (e) => {
    e.stopPropagation()
    const ok = await confirm({ title: 'Hapus transaksi?', message: `${title} · ${formatRupiah(tx.amount)}` })
    if (ok) { dispatch({ type: 'tx/delete', id: tx.id }); toast('Transaksi dihapus') }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onEdit(tx)}
      onKeyDown={(e) => e.key === 'Enter' && onEdit(tx)}
      className="flex items-center gap-3 bg-paper border-2 border-ink rounded-[22px] p-2.5 pr-2 shadow-pop-sm active:translate-y-[2px] active:shadow-none transition-transform cursor-pointer"
    >
      <Badge icon={transfer ? 'swap' : income ? 'wallet' : cat?.icon} color={transfer ? '#F9DDD3' : income ? '#C9D6C5' : cat?.color} size={46} />
      <div className="flex-1 min-w-0">
        <p className="font-black leading-tight truncate">{title}</p>
        <p className="text-xs font-bold text-ink-soft truncate">{showDate && `${formatDateShort(tx.date)} · `}{sub}</p>
        {tx.note && transfer && <p className="text-[11px] font-bold text-ink-soft truncate">{tx.note}</p>}
      </div>
      <div className="text-right">
        <p className={`font-black ${income ? 'text-[#4F7050]' : ''}`}>{prefix}{m(tx.amount)}</p>
        {saving && <p className="text-[10px] font-extrabold text-ink-soft">ditabung</p>}
      </div>
      <button aria-label="Hapus" onClick={del} className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-ink-soft active:bg-peach-soft">
        <Trash2 size={18} strokeWidth={2.4} />
      </button>
    </div>
  )
}
