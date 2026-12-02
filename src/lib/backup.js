import { normalize } from './defaults.js'

export function exportBackup(state) {
  const now = new Date().toISOString()
  const data = { ...state, exportedAt: now, settings: { ...state.settings, lastBackup: now } }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  a.href = url
  a.download = `pocketplan-backup-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return now
}

export async function readBackupFile(file) {
  const text = await file.text()
  let json
  try { json = JSON.parse(text) } catch { throw new Error('File bukan JSON yang valid.') }
  return normalize(json, { strict: true })
}

export function daysSince(iso) {
  if (!iso) return null
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
}
