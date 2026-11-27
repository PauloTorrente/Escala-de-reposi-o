// funcoes de data (tudo no formato AAAA-MM-DD)

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
export const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

const pad = (n) => String(n).padStart(2, '0')

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromISO = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayISO = () => toISO(new Date())
export const monthKeyOf = (iso) => iso.slice(0, 7)
export const currentMonthKey = () => todayISO().slice(0, 7)

// avanca ou volta meses
export function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

// todos os dias do mes
export function daysOfMonth(key) {
  const [y, m] = key.split('-').map(Number)
  const out = []
  const d = new Date(y, m - 1, 1)
  while (d.getMonth() === m - 1) {
    out.push(toISO(d))
    d.setDate(d.getDate() + 1)
  }
  return out
}

// lista os meses entre dois meses
export function monthRange(fromKey, toKey) {
  const out = []
  let k = fromKey
  let guard = 0
  while (k <= toKey && guard++ < 240) {
    out.push(k)
    k = shiftMonth(k, 1)
  }
  return out
}

export const weekdayOf = (iso) => fromISO(iso).getDay()

// formata como dd/mm
export const short = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
// formata como dd/mm/aaaa
export const full = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`

export const inRange = (iso, start, end) => iso >= start && iso <= (end || start)

// "05 a 30/01" ou "29/04 a 09/05", igual na planilha
export function rangeLabel(start, end) {
  if (!end || end === start) return short(start)
  if (start.slice(0, 7) === end.slice(0, 7)) return `${start.slice(8, 10)} a ${short(end)}`
  return `${short(start)} a ${short(end)}`
}

// "12, 13, 16 e 17/03"
export function daysLabel(days) {
  const list = [...days].sort()
  const sameMonth = list.every((d) => d.slice(0, 7) === list[0].slice(0, 7))
  const parts = list.map((d, i) => (sameMonth && i < list.length - 1 ? d.slice(8, 10) : short(d)))
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}` : parts[0]
}

// soma dias numa data
export function addDaysISO(iso, n) {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

// todos os dias entre duas datas
export function daysBetween(start, end) {
  const out = []
  for (let d = start; d <= end && out.length < 400; d = addDaysISO(d, 1)) out.push(d)
  return out
}

// primeira segunda-feira do mes
function firstMonday(key) {
  return daysOfMonth(key).find((d) => weekdayOf(d) === 1)
}

// periodo da escala: semanas completas (segunda a domingo) ou o mes exato
export function defaultPeriod(key, mode) {
  if (mode === 'mes') {
    const d = daysOfMonth(key)
    return { start: d[0], end: d[d.length - 1] }
  }
  return { start: firstMonday(key), end: addDaysISO(firstMonday(shiftMonth(key, 1)), -1) }
}

// periodo do mes (usa o ajuste manual se tiver)
export function periodOf(key, state) {
  return state.periods?.[key] || defaultPeriod(key, state.settings.periodMode)
}

// dia no formato da planilha: "02" se for do mes, "01/04" se for de outro mes
export function dayLabel(iso, key) {
  return iso.slice(0, 7) === key ? iso.slice(8, 10) : short(iso)
}

// ve se o periodo cai no mes
export function overlapsMonth(start, end, key) {
  const days = daysOfMonth(key)
  return (end || start) >= days[0] && start <= days[days.length - 1]
}

// feriados

function easter(year) {
  // calcula a data da pascoa
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

const addDays = (date, n) => {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

// feriados nacionais do ano
export function nationalHolidays(year) {
  const e = easter(year)
  const list = [
    [`${year}-01-01`, 'Feriado - Confraternização Universal'],
    [toISO(addDays(e, -48)), 'Carnaval - ponto facultativo'],
    [toISO(addDays(e, -47)), 'Feriado - Carnaval'],
    [toISO(addDays(e, -46)), 'Quarta-feira de Cinzas - sem expediente'],
    [toISO(addDays(e, -2)), 'Feriado - Sexta-feira Santa'],
    [`${year}-04-21`, 'Feriado - Tiradentes'],
    [`${year}-05-01`, 'Feriado - Dia do Trabalho'],
    [toISO(addDays(e, 60)), 'Corpus Christi - ponto facultativo'],
    [`${year}-09-07`, 'Feriado - Independência do Brasil'],
    [`${year}-10-12`, 'Feriado - Nossa Senhora Aparecida'],
    [`${year}-10-28`, 'Dia do Servidor Público - ponto facultativo'],
    [`${year}-11-02`, 'Feriado - Finados'],
    [`${year}-11-15`, 'Feriado - Proclamação da República'],
    [`${year}-11-20`, 'Feriado - Consciência Negra'],
    [`${year}-12-24`, 'Véspera de Natal - ponto facultativo'],
    [`${year}-12-25`, 'Feriado - Natal'],
    [`${year}-12-31`, 'Véspera de Ano Novo - ponto facultativo'],
  ]
  return list.map(([date, reason]) => ({ date, reason }))
}
