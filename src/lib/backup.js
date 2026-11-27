import { downloadFile } from './storage.js'
import { todayISO, full } from './dates.js'

const KEY = 'escala-ultimo-backup'

// salva o arquivo de backup e guarda a data
export function saveBackup(state) {
  downloadFile(`escala-reposicao-backup-${todayISO()}.json`, JSON.stringify(state, null, 2), 'application/json')
  localStorage.setItem(KEY, todayISO())
}

// le o arquivo de backup (devolve null se nao for valido)
export async function readBackup(file) {
  try {
    const data = JSON.parse(await file.text())
    return Array.isArray(data.people) ? data : null
  } catch {
    return null
  }
}

// data do ultimo backup ("27/11/2026") ou null
export function lastBackup() {
  const d = localStorage.getItem(KEY)
  return d ? full(d) : null
}
