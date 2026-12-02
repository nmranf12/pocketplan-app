import React, { createContext, useContext, useEffect, useReducer } from 'react'
import { defaultState, normalize, emptyPlan, OTHER_ID, BILL_ID } from './defaults.js'
import { uid } from './format.js'

const KEY = 'pocketplan:v1'

function load() {
  let raw = null
  try {
    raw = localStorage.getItem(KEY)
    if (!raw) return defaultState()
    return normalize(JSON.parse(raw))
  } catch (e) {
    // data rusak: simpan salinan mentah supaya tidak hilang diam-diam
    try { if (raw) localStorage.setItem(KEY + ':corrupt', raw) } catch {}
    return defaultState()
  }
}

function reducer(s, a) {
  switch (a.type) {
    case 'tx/add': return { ...s, transactions: [a.tx, ...s.transactions] }
    case 'tx/update': return { ...s, transactions: s.transactions.map((t) => (t.id === a.tx.id ? a.tx : t)) }
    case 'tx/delete': return {
      ...s,
      transactions: s.transactions.filter((t) => t.id !== a.id),
      bills: s.bills.map((b) => {
        const paid = Object.fromEntries(Object.entries(b.paid).filter(([, txId]) => txId !== a.id))
        return { ...b, paid }
      }),
    }
    case 'wallet/add': return { ...s, wallets: [...s.wallets, a.wallet] }
    case 'wallet/update': return { ...s, wallets: s.wallets.map((w) => (w.id === a.wallet.id ? { ...w, ...a.wallet } : w)) }
    case 'wallet/delete': {
      if (s.wallets.length <= 1) return s
      const rest = s.wallets.filter((w) => w.id !== a.id)
      const fb = rest[0].id
      const fix = (x) => (x === a.id ? fb : x)
      return {
        ...s,
        wallets: rest,
        settings: { ...s.settings, defaultWalletId: fix(s.settings.defaultWalletId) },
        transactions: s.transactions
          .map((t) => ({ ...t, walletId: fix(t.walletId), toWalletId: t.toWalletId ? fix(t.toWalletId) : null }))
          .filter((t) => t.type !== 'transfer' || t.walletId !== t.toWalletId),
        quickAdds: s.quickAdds.map((q) => ({ ...q, walletId: fix(q.walletId) })),
        bills: s.bills.map((b) => ({ ...b, walletId: fix(b.walletId) })),
      }
    }
    case 'cat/add': return { ...s, categories: [...s.categories, a.cat], settings: { ...s.settings, budgetCatIds: [...(s.settings.budgetCatIds || []), a.cat.id] } }
    case 'cat/update': return { ...s, categories: s.categories.map((c) => (c.id === a.cat.id ? { ...c, ...a.cat } : c)) }
    case 'cat/delete': {
      const plans = Object.fromEntries(Object.entries(s.plans).map(([k, p]) => {
        const { [a.id]: _, ...budgets } = p.budgets
        const { [a.id]: __, ...calc } = p.calc || {}
        return [k, { ...p, budgets, calc }]
      }))
      return {
        ...s, plans,
        settings: { ...s.settings, budgetCatIds: (s.settings.budgetCatIds || []).filter((id) => id !== a.id) },
        categories: s.categories.filter((c) => c.id !== a.id),
        transactions: s.transactions.map((t) => (t.categoryId === a.id ? { ...t, categoryId: OTHER_ID } : t)),
        quickAdds: s.quickAdds.map((q) => (q.categoryId === a.id ? { ...q, categoryId: OTHER_ID } : q)),
      }
    }
    case 'qa/add': return { ...s, quickAdds: [...s.quickAdds, a.qa] }
    case 'qa/update': return { ...s, quickAdds: s.quickAdds.map((q) => (q.id === a.qa.id ? a.qa : q)) }
    case 'qa/delete': return { ...s, quickAdds: s.quickAdds.filter((q) => q.id !== a.id) }
    case 'bill/add': return { ...s, bills: [...s.bills, a.bill] }
    case 'bill/update': return { ...s, bills: s.bills.map((b) => (b.id === a.bill.id ? { ...b, ...a.bill } : b)) }
    case 'bill/delete': return { ...s, bills: s.bills.filter((b) => b.id !== a.id) }
    case 'bill/pay': return {
      ...s,
      transactions: [a.tx, ...s.transactions],
      bills: s.bills.map((b) => (b.id === a.billId ? { ...b, paid: { ...b.paid, [a.ym]: a.tx.id } } : b)),
    }
    case 'plan/set': return { ...s, plans: { ...s.plans, [a.ym]: { ...emptyPlan(), ...(s.plans[a.ym] || {}), ...a.patch } } }
    case 'settings/set': return { ...s, settings: { ...s.settings, ...a.patch } }
    case 'import': return a.data
    case 'reset': return defaultState()
    default: return s
  }
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, load)
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) { console.warn('Gagal menyimpan', e) }
  }, [state])
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

export function newTx(p) { return { id: uid(), type: 'expense', categoryId: OTHER_ID, walletId: 'tunai', toWalletId: null, name: '', note: '', ...p } }
export { BILL_ID }
