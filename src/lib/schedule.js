import { inRange, monthRange, weekdayOf, daysBetween, periodOf, addDaysISO } from './dates.js'

export const SHIFTS = [
  { id: 'manha', label: 'Manhã' },
  { id: 'tarde', label: 'Tarde' },
]

export const ABSENCE_TYPES = [
  'Férias',
  'Licença',
  'Licença capacitação',
  'Folga',
  'Folga eleitoral',
  'Afastamento',
  'Atestado',
  'Outro',
]

// tipos de dia especial
export const CLOSURE_KINDS = [
  { id: 'fechado', label: 'Sem expediente' },
  { id: 'unico', label: 'Escala reduzida (1 pessoa no dia todo)' },
]

export const slotKey = (date, shift, i = 0) => `${date}|${shift}|${i}`

// ve se o dia e especial (fechado ou escala reduzida)
export function closureFor(date, closures) {
  return closures.find((c) => inRange(date, c.start, c.end)) || null
}

// ve se a ausencia pega esse dia (periodo ou dias soltos)
export function absenceHits(a, date) {
  return a.days?.length ? a.days.includes(date) : inRange(date, a.start, a.end)
}

// ve se a pessoa esta ausente
export function absenceFor(personId, date, absences) {
  return absences.find((a) => a.personId === personId && absenceHits(a, date)) || null
}

// ve se a pessoa pode trabalhar no dia e turno ('dia' = qualquer turno)
export function canWork(person, date, shift, absences) {
  if (person.active === false) return false
  if (shift === 'dia' ? !(person.shifts?.manha || person.shifts?.tarde) : !person.shifts?.[shift]) return false
  const wd = weekdayOf(date)
  if (person.weekdays && !person.weekdays.includes(wd)) return false
  return !absenceFor(person.id, date, absences)
}

// escolhe a pessoa de um lugar da escala e passa ela pro fim da fila
function fillSlot({ key, date, shift, queue, queues, state, byId, usedToday, taken }) {
  const ov = state.overrides[key]
  let personId = null
  let manual = false

  if (ov !== undefined) {
    personId = ov || null // vazio de proposito
    manual = true
  } else {
    const ok = (id) => byId[id] && canWork(byId[id], date, shift, state.absences)
    // dia todo: vai quem esta ha mais tempo sem trabalhar, de qualquer turno
    if (shift === 'dia') queue.sort((a, b) => (queues.last[a] ?? '').localeCompare(queues.last[b] ?? ''))
    personId =
      queue.find((id) => ok(id) && !usedToday.has(id)) ??
      (state.settings.allowDouble ? queue.find((id) => ok(id) && !taken.includes(id)) : undefined) ??
      null
  }

  if (personId) {
    usedToday.add(personId)
    queues.last[personId] = date
    // no dia todo a pessoa tambem vai pro fim da fila do turno dela
    const filas = shift === 'dia' ? [queue, queues.manha, queues.tarde] : [queue]
    for (const q of filas) {
      const idx = q.indexOf(personId)
      if (idx >= 0) {
        q.splice(idx, 1)
        q.push(personId)
      }
    }
  }
  return { key, personId, manual }
}

// monta a escala de um periodo (quem esta ausente e pulado mas nao perde a vez)
function generatePeriod(days, state, queues) {
  const { people, closures, settings } = state
  const perShift = Math.max(1, Number(settings.perShift) || 1)
  const byId = Object.fromEntries(people.map((p) => [p.id, p]))
  const rows = []

  for (const date of days) {
    const wd = weekdayOf(date)
    const closure = closureFor(date, closures)
    const open = settings.openWeekdays.includes(wd)

    // escala reduzida: uma pessoa so no dia todo
    if (closure?.kind === 'unico') {
      const usedToday = new Set()
      const slot = fillSlot({ key: slotKey(date, 'dia'), date, shift: 'dia', queue: queues.dia, queues, state, byId, usedToday, taken: [] })
      rows.push({ date, wd, single: true, reason: closure.reason, slots: { dia: [slot] } })
      continue
    }

    // fim de semana
    if (!open) {
      rows.push({ date, wd, closed: true, weekend: true, reason: '' })
      continue
    }

    // feriado / sem expediente
    if (closure) {
      rows.push({ date, wd, closed: true, weekend: false, reason: closure.reason })
      continue
    }

    const usedToday = new Set()
    const slots = {}
    for (const { id: shift } of SHIFTS) {
      slots[shift] = []
      for (let i = 0; i < perShift; i++) {
        const taken = slots[shift].map((s) => s.personId)
        slots[shift].push(fillSlot({ key: slotKey(date, shift, i), date, shift, queue: queues[shift], queues, state, byId, usedToday, taken }))
      }
    }
    rows.push({ date, wd, slots })
  }
  return rows
}

// fila inicial de cada turno
function initialQueues(people) {
  const active = people.filter((p) => p.active !== false)
  const ids = active.map((p) => p.id)
  const half = Math.floor(ids.length / 2)
  const has = (id, s) => people.find((p) => p.id === id).shifts?.[s]
  return {
    manha: ids.filter((id) => has(id, 'manha')),
    // tarde comeca em outra pessoa
    tarde: [...ids.slice(half), ...ids.slice(0, half)].filter((id) => has(id, 'tarde')),
    dia: ids.filter((id) => has(id, 'manha') || has(id, 'tarde')),
    last: {},
  }
}

// gera a escala continuando o rodizio dos meses anteriores
export function buildSchedule(monthKey, state) {
  const first = state.settings.rotationStart && state.settings.rotationStart <= monthKey ? state.settings.rotationStart : monthKey
  const queues = initialQueues(state.people)
  let rows = []
  let lastDay = ''
  for (const k of monthRange(first, monthKey)) {
    const { start, end } = periodOf(k, state)
    // nao repete dias que ja entraram no periodo anterior
    const from = k === monthKey || !lastDay || start > lastDay ? start : addDaysISO(lastDay, 1)
    rows = generatePeriod(daysBetween(from, end), state, queues)
    if (k !== monthKey) lastDay = end > lastDay ? end : lastDay
  }
  return rows
}

// todos os lugares preenchiveis de uma linha
export function slotsOf(row) {
  if (row.closed) return []
  return Object.values(row.slots).flat()
}

// conta quantas vezes cada um foi escalado
export function countAssignments(rows) {
  const counts = {}
  for (const r of rows) {
    if (r.closed) continue
    for (const [shift, list] of Object.entries(r.slots)) {
      for (const s of list) {
        if (!s.personId) continue
        counts[s.personId] ??= { manha: 0, tarde: 0, dia: 0 }
        counts[s.personId][shift]++
      }
    }
  }
  return counts
}
