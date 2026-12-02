import React, { useCallback, useEffect, useState } from 'react'
import { Home as HomeIcon, ScrollText, Plus, PieChart, UserRound } from 'lucide-react'
import Home from './pages/Home.jsx'
import History from './pages/History.jsx'
import Report from './pages/Report.jsx'
import Account from './pages/Account.jsx'
import TxSheet from './components/TxSheet.jsx'
import { currentYm } from './lib/format.js'

const TABS = [
  { id: 'home', label: 'Beranda', Icon: HomeIcon },
  { id: 'history', label: 'Riwayat', Icon: ScrollText },
  { id: 'add' },
  { id: 'report', label: 'Laporan', Icon: PieChart },
  { id: 'account', label: 'Akun', Icon: UserRound },
]

export default function App() {
  const [page, setPage] = useState('home')
  const [histYm, setHistYm] = useState(currentYm())
  const [repYm, setRepYm] = useState(currentYm())
  const [repTab, setRepTab] = useState('report')
  const [sheet, setSheet] = useState({ open: false, tx: null, type: 'expense' })

  const go = useCallback((p, opts = {}) => {
    if (opts.tab) { setRepTab(opts.tab); if (opts.tab === 'plan') setRepYm(currentYm()) }
    setPage(p)
  }, [])

  useEffect(() => { window.scrollTo({ top: 0 }) }, [page])

  const openAdd = () => setSheet({ open: true, tx: null, type: 'expense' })
  const openTransfer = () => setSheet({ open: true, tx: null, type: 'transfer' })
  const openEdit = (tx) => setSheet({ open: true, tx, type: tx.type })
  const closeSheet = () => setSheet((s) => ({ ...s, open: false }))

  return (
    <div className="mx-auto w-full max-w-md min-h-dvh relative">
      <main className="px-4 pb-36 pt-[max(12px,env(safe-area-inset-top))]">
        {page === 'home' && <Home go={go} onTransfer={openTransfer} />}
        {page === 'history' && <History ym={histYm} setYm={setHistYm} onEdit={openEdit} onAdd={openAdd} />}
        {page === 'report' && <Report ym={repYm} setYm={setRepYm} tab={repTab} setTab={setRepTab} />}
        {page === 'account' && <Account />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none" aria-label="Navigasi utama">
        <div className="pointer-events-auto w-full max-w-md bg-paper border-t-[2.5px] border-x-[2.5px] border-ink rounded-t-[28px] px-2 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] grid grid-cols-5 items-end">
          {TABS.map((t) =>
            t.id === 'add' ? (
              <div key="add" className="flex justify-center">
                <button
                  aria-label="Tambah transaksi"
                  onClick={openAdd}
                  className="-mt-9 w-[68px] h-[68px] rounded-full bg-peach border-[3px] border-ink shadow-pop flex items-center justify-center
                    active:translate-x-[2px] active:translate-y-[3px] active:shadow-none transition-transform duration-75"
                >
                  <Plus size={34} strokeWidth={3.4} />
                </button>
              </div>
            ) : (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                aria-current={page === t.id ? 'page' : undefined}
                className="flex flex-col items-center justify-center gap-0.5 min-h-[56px] rounded-2xl"
              >
                <span className={`px-4 py-1 rounded-full border-2 transition-colors ${page === t.id ? 'bg-butter border-ink' : 'border-transparent'}`}>
                  <t.Icon size={22} strokeWidth={page === t.id ? 3 : 2.4} />
                </span>
                <span className={`text-[11px] ${page === t.id ? 'font-black' : 'font-bold text-ink-soft'}`}>{t.label}</span>
              </button>
            ),
          )}
        </div>
      </nav>

      <TxSheet open={sheet.open} tx={sheet.tx} defaultType={sheet.type} onClose={closeSheet} />
    </div>
  )
}
