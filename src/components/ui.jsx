import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { X, ChevronLeft, ChevronRight, Check } from 'lucide-react'
import { formatNumber, parseNumber, monthLabel, MONTHS_SHORT, addMonths } from '../lib/format.js'
import { Cat } from './art.jsx'

export function Card({ className = '', color, children, ...rest }) {
  return (
    <div className={`pp-card ${className}`} style={color ? { background: color } : undefined} {...rest}>
      {children}
    </div>
  )
}

const VARIANTS = {
  primary: 'bg-sage',
  peach: 'bg-peach',
  butter: 'bg-butter',
  paper: 'bg-paper',
  danger: 'bg-rose',
}
export function Btn({ variant = 'primary', className = '', small = false, children, ...rest }) {
  return (
    <button
      type="button"
      className={`pp-btn ${VARIANTS[variant]} ${small ? '!min-h-[40px] !px-3 text-sm' : 'text-base'} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function IconBtn({ children, label, className = '', ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`inline-flex items-center justify-center w-11 h-11 rounded-2xl border-2 border-ink bg-paper shadow-pop-sm
        active:translate-x-[2px] active:translate-y-[3px] active:shadow-none transition-transform duration-75 ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      {label && <span className="block text-sm font-extrabold mb-1.5 ml-1">{label}</span>}
      {children}
      {hint && !error && <span className="block text-xs font-semibold text-ink-soft mt-1 ml-1">{hint}</span>}
      {error && <span className="block text-xs font-extrabold text-[#B5584A] mt-1 ml-1">{error}</span>}
    </label>
  )
}

export function RupiahInput({ value, onChange, placeholder = '0', autoFocus, big = false }) {
  return (
    <div className="relative">
      <span className={`absolute left-4 top-1/2 -translate-y-1/2 font-black text-ink-soft ${big ? 'text-xl' : ''}`}>Rp</span>
      <input
        className={`pp-input !pl-12 ${big ? '!text-2xl !min-h-[58px]' : ''}`}
        inputMode="numeric"
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={formatNumber(value)}
        onChange={(e) => onChange(parseNumber(e.target.value))}
      />
    </div>
  )
}

export function ProgressBar({ pct, color = '#F5D982', over = false }) {
  const w = Math.min(100, Math.max(0, pct * 100))
  return (
    <div className="h-5 w-full rounded-full border-2 border-ink bg-paper overflow-hidden">
      <div
        className="h-full rounded-full border-r-2 border-ink transition-all duration-500"
        style={{ width: `${w}%`, background: over ? '#E39A8D' : color, borderRightWidth: w > 0 && w < 100 ? 2 : 0 }}
      />
    </div>
  )
}

export function Empty({ title, text, action, mood = 'sleepy' }) {
  return (
    <div className="flex flex-col items-center text-center py-8 px-6">
      <Cat size={84} mood={mood === 'sleepy' ? 'dot' : 'happy'} className="anim-bob" />
      <p className="font-black text-lg mt-3">{title}</p>
      {text && <p className="text-sm font-semibold text-ink-soft mt-1 max-w-[260px]">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Sheet({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center anim-fade" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/45" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[92dvh] flex flex-col bg-cream border-[2.5px] border-b-0 border-ink rounded-t-[30px] anim-sheet">
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-xl font-black">{title}</h2>
          <IconBtn label="Tutup" onClick={onClose}><X size={20} strokeWidth={2.6} /></IconBtn>
        </div>
        <div className="overflow-y-auto px-5 pb-5 pt-2 flex-1">{children}</div>
        {footer && <div className="px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] border-t-2 border-ink bg-paper rounded-t-none">{footer}</div>}
      </div>
    </div>
  )
}

// ---------- Konfirmasi & Toast ----------
const FeedbackCtx = createContext(null)
export const useConfirm = () => useContext(FeedbackCtx).confirm
export const useToast = () => useContext(FeedbackCtx).toast

export function FeedbackProvider({ children }) {
  const [dlg, setDlg] = useState(null)
  const [toastState, setToastState] = useState(null)
  const timer = useRef(null)

  const confirm = useCallback((opts) => new Promise((resolve) => setDlg({ ...opts, resolve })), [])
  const toast = useCallback((message, action) => {
    clearTimeout(timer.current)
    setToastState({ message, action, key: Math.random() })
    timer.current = setTimeout(() => setToastState(null), action ? 5000 : 2600)
  }, [])

  const close = (v) => { dlg?.resolve(v); setDlg(null) }

  return (
    <FeedbackCtx.Provider value={{ confirm, toast }}>
      {children}
      {dlg && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-6 anim-fade">
          <div className="absolute inset-0 bg-ink/50" onClick={() => close(false)} />
          <div className="pp-card relative w-full max-w-sm p-5 anim-sheet">
            <div className="flex justify-center -mt-14 mb-1"><Cat size={72} mood="dot" /></div>
            <h3 className="text-xl font-black text-center">{dlg.title || 'Yakin?'}</h3>
            <p className="text-sm font-semibold text-ink-soft text-center mt-1.5">{dlg.message}</p>
            <div className="grid grid-cols-2 gap-3 mt-5">
              <Btn variant="paper" onClick={() => close(false)}>Batal</Btn>
              <Btn variant="danger" onClick={() => close(true)}>{dlg.confirmLabel || 'Hapus'}</Btn>
            </div>
          </div>
        </div>
      )}
      {toastState && (
        <div className="fixed left-0 right-0 bottom-28 z-[60] flex justify-center px-4 pointer-events-none anim-sheet" key={toastState.key}>
          <div className="pointer-events-auto max-w-md w-full flex items-center gap-3 bg-ink text-paper rounded-2xl px-4 py-3 font-bold text-sm shadow-pop-sm">
            <Check size={18} className="text-butter shrink-0" strokeWidth={3} />
            <span className="flex-1">{toastState.message}</span>
            {toastState.action && (
              <button
                className="text-butter font-black px-2 min-h-[36px]"
                onClick={() => { toastState.action.onClick(); setToastState(null) }}
              >
                {toastState.action.label}
              </button>
            )}
          </div>
        </div>
      )}
    </FeedbackCtx.Provider>
  )
}

// ---------- Pemilih bulan ----------
export function MonthPicker({ ym, onChange, min, max }) {
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(Number(ym.slice(0, 4)))
  useEffect(() => setYear(Number(ym.slice(0, 4))), [ym])
  const cur = Number(ym.slice(5))
  return (
    <>
      <div className="flex items-center gap-2">
        <IconBtn label="Bulan sebelumnya" onClick={() => onChange(addMonths(ym, -1))}><ChevronLeft size={22} strokeWidth={2.8} /></IconBtn>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex-1 min-h-[44px] rounded-2xl border-2 border-ink bg-butter font-black text-base shadow-pop-sm active:translate-y-[2px] active:shadow-none"
        >
          {monthLabel(ym)}
        </button>
        <IconBtn label="Bulan berikutnya" onClick={() => onChange(addMonths(ym, 1))}><ChevronRight size={22} strokeWidth={2.8} /></IconBtn>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="Pilih bulan">
        <div className="flex items-center justify-between mb-4">
          <IconBtn label="Tahun sebelumnya" onClick={() => setYear((y) => y - 1)}><ChevronLeft size={22} strokeWidth={2.8} /></IconBtn>
          <span className="text-2xl font-black">{year}</span>
          <IconBtn label="Tahun berikutnya" onClick={() => setYear((y) => y + 1)}><ChevronRight size={22} strokeWidth={2.8} /></IconBtn>
        </div>
        <div className="grid grid-cols-3 gap-3 pb-2">
          {MONTHS_SHORT.map((m, i) => {
            const val = `${year}-${String(i + 1).padStart(2, '0')}`
            const active = val === ym
            return (
              <button
                key={m}
                type="button"
                onClick={() => { onChange(val); setOpen(false) }}
                className={`min-h-[52px] rounded-2xl border-2 border-ink font-black shadow-pop-sm active:translate-y-[2px] active:shadow-none ${active ? 'bg-sage' : 'bg-paper'}`}
              >
                {m}
              </button>
            )
          })}
        </div>
      </Sheet>
    </>
  )
}

export function SectionTitle({ children, right }) {
  return (
    <div className="flex items-center justify-between mb-2.5 px-1">
      <h3 className="text-lg font-black">{children}</h3>
      {right}
    </div>
  )
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="flex p-1 gap-1 rounded-2xl border-2 border-ink bg-paper">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`flex-1 min-h-[42px] rounded-xl font-black text-sm transition-colors ${value === o.value ? 'bg-ink text-paper' : 'text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Money({ value, hidden, className = '', sign = false, fmt }) {
  return <span className={className}>{fmt(value, { hidden, sign })}</span>
}
