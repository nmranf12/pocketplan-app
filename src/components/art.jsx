import React from 'react'
import {
  Utensils, Bike, TrainFront, Bus, ShoppingBag, Receipt, HeartHandshake, PiggyBank, Gamepad2, Sparkles,
  Coffee, Cookie, Wallet, Shirt, Home, Car, Gift, Music, BookOpen, Pill, Plane, Smartphone, Fuel, Landmark, Banknote, CreditCard, ArrowLeftRight,
} from 'lucide-react'

export const ICONS = {
  utensils: Utensils, bike: Bike, train: TrainFront, bus: Bus, bag: ShoppingBag, receipt: Receipt,
  heart: HeartHandshake, piggy: PiggyBank, game: Gamepad2, sparkles: Sparkles, coffee: Coffee, cookie: Cookie,
  wallet: Wallet, shirt: Shirt, home: Home, car: Car, gift: Gift, music: Music, book: BookOpen, pill: Pill,
  plane: Plane, phone: Smartphone, fuel: Fuel, bank: Landmark, banknote: Banknote, card: CreditCard, swap: ArrowLeftRight,
}

export function Icon({ name, size = 20, strokeWidth = 2.4, className = '' }) {
  const C = ICONS[name] || Sparkles
  return <C size={size} strokeWidth={strokeWidth} className={className} />
}

export function Badge({ icon, color = '#F5D982', size = 44 }) {
  return (
    <span
      className="inline-flex items-center justify-center shrink-0 border-2 border-ink rounded-2xl"
      style={{ width: size, height: size, background: color }}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} />
    </span>
  )
}

// Maskot kucing kecil
export function Cat({ size = 72, mood = 'happy', className = '' }) {
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className={className} aria-hidden="true">
      <g stroke="#302A28" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 34 L16 10 L33 22 Z" fill="#F5D982" />
        <path d="M66 34 L64 10 L47 22 Z" fill="#F5D982" />
        <path d="M18 28 L19 18 L26 23 Z" fill="#F3B7A6" strokeWidth="0" />
        <path d="M62 28 L61 18 L54 23 Z" fill="#F3B7A6" strokeWidth="0" />
        <ellipse cx="40" cy="44" rx="29" ry="25" fill="#F5D982" />
        <ellipse cx="29" cy="49" rx="5" ry="3.5" fill="#F3B7A6" strokeWidth="0" />
        <ellipse cx="51" cy="49" rx="5" ry="3.5" fill="#F3B7A6" strokeWidth="0" />
        {mood === 'happy' ? (
          <>
            <path d="M27 40 Q31 35 35 40" fill="none" />
            <path d="M45 40 Q49 35 53 40" fill="none" />
          </>
        ) : (
          <>
            <circle cx="31" cy="40" r="2.2" fill="#302A28" />
            <circle cx="49" cy="40" r="2.2" fill="#302A28" />
          </>
        )}
        <path d="M37 47 L43 47 L40 51 Z" fill="#F3B7A6" strokeWidth="2" />
        <path d="M40 51 Q40 55 36 55 M40 51 Q40 55 44 55" fill="none" strokeWidth="2.4" />
        <path d="M18 46 L8 44 M18 50 L8 52 M62 46 L72 44 M62 50 L72 52" fill="none" strokeWidth="2" />
      </g>
    </svg>
  )
}

export function Coin({ size = 40, className = '' }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill="#F5D982" stroke="#302A28" strokeWidth="3" />
      <circle cx="24" cy="24" r="12" fill="none" stroke="#302A28" strokeWidth="2" strokeDasharray="3 3" />
      <path d="M24 17 V31 M20 21 Q24 18 28 21 M20 27 Q24 31 28 27" fill="none" stroke="#302A28" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function WalletArt({ size = 64, className = '' }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <g stroke="#302A28" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <rect x="6" y="16" width="48" height="36" rx="9" fill="#91A98B" />
        <path d="M10 16 L40 8 L44 16" fill="#F3B7A6" />
        <rect x="36" y="28" width="24" height="14" rx="7" fill="#F5D982" />
        <circle cx="45" cy="35" r="2" fill="#302A28" stroke="none" />
      </g>
    </svg>
  )
}

export function Sprinkles() {
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true">
      <path d="M20 4 L23 16 L36 20 L23 24 L20 36 L17 24 L4 20 L17 16 Z" fill="#F5D982" stroke="#302A28" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  )
}
