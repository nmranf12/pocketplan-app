import React, { useRef, useState } from 'react'
import { CalendarDays, Banknote, Tags, Zap, Receipt, Wallet, Download, Upload, Trash2, ChevronRight, User, BellRing, Minus, Plus } from 'lucide-react'
import { Card, Btn, Field, SectionTitle, useConfirm, useToast } from '../components/ui.jsx'
import { Cat } from '../components/art.jsx'
import { QuickAddManager, BillManager, CategoryManager, WalletManager } from '../components/Managers.jsx'
import { useStore } from '../lib/store.jsx'
import { exportBackup, readBackupFile, daysSince } from '../lib/backup.js'
import { formatDateTime } from '../lib/format.js'

export default function Account() {
  const { state, dispatch } = useStore()
  const confirm = useConfirm()
  const toast = useToast()
  const fileRef = useRef(null)
  const [sheet, setSheet] = useState(null)
  const s = state.settings
  const since = daysSince(s.lastBackup)

  const set = (patch) => dispatch({ type: 'settings/set', patch })

  const doExport = () => {
    const now = exportBackup(state)
    set({ lastBackup: now })
    toast('File backup diunduh')
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = await readBackupFile(file)
      const ok = await confirm({
        title: 'Pulihkan data?',
        message: `File berisi ${data.transactions.length} transaksi. Semua data di HP ini akan DIGANTI dengan isi file.`,
        confirmLabel: 'Pulihkan',
      })
      if (!ok) return
      dispatch({ type: 'import', data })
      toast('Data berhasil dipulihkan')
    } catch (err) {
      await confirm({ title: 'Gagal memulihkan', message: err.message || 'File tidak bisa dibaca.', confirmLabel: 'Oke' })
    }
  }

  const reset = async () => {
    if (!(await confirm({ title: 'Hapus SEMUA data?', message: 'Semua transaksi, rencana, kategori, dan pengaturan akan hilang permanen. Sebaiknya backup dulu.', confirmLabel: 'Lanjut' }))) return
    if (!(await confirm({ title: 'Yakin banget?', message: 'Ini tidak bisa dibatalkan.', confirmLabel: 'Ya, hapus semua' }))) return
    dispatch({ type: 'reset' })
    toast('Semua data direset')
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3 pt-2">
        <Cat size={64} mood="dot" />
        <div><h1 className="text-[26px] leading-7 font-black">Akun</h1><p className="text-sm font-bold text-ink-soft">{state.transactions.length} transaksi tersimpan</p></div>
      </header>

      <section className="space-y-3">
        <SectionTitle>Pengaturan</SectionTitle>
        <Card className="p-4 space-y-4">
          <Field label="Nama panggilan">
            <div className="relative"><User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft" strokeWidth={2.6} />
              <input className="pp-input !pl-11" value={s.name} maxLength={20} onChange={(e) => set({ name: e.target.value })} placeholder="Kamu" /></div>
          </Field>
          <Field label="Tanggal gajian" hint="Dipakai untuk menghitung jatah harian. Bulan pendek otomatis memakai tanggal terakhir.">
            <div className="flex items-center gap-3">
              <CalendarDays size={22} strokeWidth={2.5} className="shrink-0" />
              <button aria-label="Kurangi" className="w-12 h-12 rounded-2xl border-2 border-ink bg-paper shadow-pop-sm active:translate-y-[2px] active:shadow-none flex items-center justify-center" onClick={() => set({ paydayDay: s.paydayDay <= 1 ? 31 : s.paydayDay - 1 })}><Minus size={20} strokeWidth={3} /></button>
              <div className="flex-1 text-center"><span className="text-3xl font-black">{s.paydayDay}</span><span className="block text-xs font-bold text-ink-soft -mt-1">setiap bulan</span></div>
              <button aria-label="Tambah" className="w-12 h-12 rounded-2xl border-2 border-ink bg-paper shadow-pop-sm active:translate-y-[2px] active:shadow-none flex items-center justify-center" onClick={() => set({ paydayDay: s.paydayDay >= 31 ? 1 : s.paydayDay + 1 })}><Plus size={20} strokeWidth={3} /></button>
            </div>
          </Field>
          <div className="flex items-center gap-3 bg-sage-soft border-2 border-ink rounded-2xl px-3 py-2.5">
            <Banknote size={22} strokeWidth={2.5} /><div className="flex-1"><p className="font-black text-sm">Mata uang</p><p className="text-xs font-bold text-ink-soft">Rupiah Indonesia (Rp) — semua nominal memakai format ini</p></div>
          </div>
        </Card>
      </section>

      <section className="space-y-3">
        <SectionTitle>Kelola</SectionTitle>
        <Row icon={<Wallet size={22} strokeWidth={2.5} />} color="#B7D7C2" title="Dompet" sub={`${state.wallets.length} dompet · ${state.wallets.map((w) => w.name).slice(0, 3).join(', ')}${state.wallets.length > 3 ? '…' : ''}`} onClick={() => setSheet('wallet')} />
        <Row icon={<Tags size={22} strokeWidth={2.5} />} color="#F5D982" title="Kategori" sub={`${state.categories.length} kategori`} onClick={() => setSheet('cat')} />
        <Row icon={<Zap size={22} strokeWidth={2.5} />} color="#F3B7A6" title="Catat cepat" sub={`${state.quickAdds.length} preset`} onClick={() => setSheet('qa')} />
        <Row icon={<Receipt size={22} strokeWidth={2.5} />} color="#D9B99B" title="Tagihan rutin" sub={`${state.bills.length} tagihan`} onClick={() => setSheet('bill')} />
      </section>

      <section className="space-y-3">
        <SectionTitle>Backup & pulihkan</SectionTitle>
        <Card className="p-4 space-y-3">
          <p className="text-sm font-bold text-ink-soft leading-snug">Data hanya tersimpan di browser HP ini. Kalau cache dihapus atau ganti HP, data hilang — jadi simpan file backup secara berkala.</p>
          <div className="bg-butter-soft border-2 border-ink rounded-2xl px-3 py-2.5">
            <p className="text-xs font-extrabold text-ink-soft">Backup terakhir</p>
            <p className="font-black">{s.lastBackup ? `${formatDateTime(s.lastBackup)} (${since === 0 ? 'hari ini' : `${since} hari lalu`})` : 'Belum pernah'}</p>
          </div>
          <Btn className="w-full" onClick={doExport}><Download size={20} strokeWidth={2.8} /> Backup ke file JSON</Btn>
          <Btn variant="butter" className="w-full" onClick={() => fileRef.current?.click()}><Upload size={20} strokeWidth={2.8} /> Pulihkan dari file</Btn>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
          <Field label="Ingatkan backup setiap">
            <div className="flex gap-2">
              {[7, 14, 30].map((d) => (
                <button key={d} onClick={() => set({ backupEveryDays: d })} className={`pp-chip flex-1 justify-center ${s.backupEveryDays === d ? 'bg-sage shadow-pop-sm' : ''}`}><BellRing size={14} strokeWidth={2.8} /> {d} hari</button>
              ))}
            </div>
          </Field>
        </Card>
      </section>

      <section className="space-y-3">
        <SectionTitle>Zona bahaya</SectionTitle>
        <Btn variant="danger" className="w-full" onClick={reset}><Trash2 size={20} strokeWidth={2.8} /> Reset semua data</Btn>
      </section>

      <p className="text-center text-xs font-bold text-ink-soft pb-2">PocketPlan · Cute Retro Money Diary 🐱</p>

      <WalletManager open={sheet === 'wallet'} onClose={() => setSheet(null)} />
      <CategoryManager open={sheet === 'cat'} onClose={() => setSheet(null)} />
      <QuickAddManager open={sheet === 'qa'} onClose={() => setSheet(null)} />
      <BillManager open={sheet === 'bill'} onClose={() => setSheet(null)} />
    </div>
  )
}

function Row({ icon, color, title, sub, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 bg-paper border-[2.5px] border-ink rounded-[24px] p-3 shadow-pop-sm text-left active:translate-x-[2px] active:translate-y-[3px] active:shadow-none transition-transform">
      <span className="w-12 h-12 rounded-2xl border-2 border-ink flex items-center justify-center" style={{ background: color }}>{icon}</span>
      <span className="flex-1"><span className="block font-black">{title}</span><span className="block text-xs font-bold text-ink-soft">{sub}</span></span>
      <ChevronRight size={22} strokeWidth={3} />
    </button>
  )
}
