import { currentMonthKey } from './dates.js'

const KEY = 'escala-reposicao:v1'

export const uid = () => Math.random().toString(36).slice(2, 10)

// dados iniciais
export const defaultState = () => ({
  month: currentMonthKey(),
  people: [],
  closures: [],
  absences: [],
  overrides: {},
  periods: {},
  settings: {
    title: '',
    subtitle: '',
    openWeekdays: [1, 2, 3, 4, 5],
    perShift: 1,
    allowDouble: false,
    periodMode: 'semanas',
    rotationStart: currentMonthKey(),
  },
})

// carrega do navegador
export function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaultState()
    const data = JSON.parse(raw)
    const base = defaultState()
    return { ...base, ...data, settings: { ...base.settings, ...(data.settings || {}) } }
  } catch {
    return defaultState()
  }
}

// salva no navegador
export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // se der erro nao salva
  }
}

// baixa um arquivo
export function downloadFile(name, content, type) {
  const blob = new Blob([content], { type })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
