import { MONTHS, WEEKDAYS, periodOf, dayLabel, rangeLabel, daysLabel, short } from './dates.js'

export const DEFAULT_TITLE = 'Escala para reposição de livros nas estantes'

// ve se a ausencia cai no periodo
export function absenceInPeriod(a, start, end) {
  if (a.days?.length) return a.days.some((d) => d >= start && d <= end)
  return a.start <= end && (a.end || a.start) >= start
}

// texto da ausencia: "Nome - Férias 05 a 30/01"
export function absenceText(a, name) {
  const when = a.days?.length ? daysLabel(a.days) : rangeLabel(a.start, a.end)
  return `${name} - ${a.type} ${when}${a.note ? ` - ${a.note}` : ''}`
}

// monta a planilha do mes do mesmo jeito que a planilha de referencia
export function sheetModel(monthKey, state, rows) {
  const [y, m] = monthKey.split('-').map(Number)
  const { start, end } = periodOf(monthKey, state)
  const byId = Object.fromEntries(state.people.map((p) => [p.id, p]))
  const nameOf = (id) => byId[id]?.name || ''

  // ausencias: equipe da manha na esquerda, da tarde na direita
  const absences = state.absences.filter((a) => absenceInPeriod(a, start, end))
  const left = []
  const right = []
  for (const a of absences) {
    const p = byId[a.personId]
    ;(p?.shifts?.manha || !p ? left : right).push({ id: a.id, text: absenceText(a, nameOf(a.personId)) })
  }

  // linhas da tabela (fim de semana vira uma linha so)
  const lines = []
  for (const r of rows) {
    const prev = lines[lines.length - 1]
    if (r.weekend) {
      if (prev?.type === 'weekend') prev.days.push(r)
      else lines.push({ type: 'weekend', key: r.date, days: [r] })
      continue
    }
    const base = { key: r.date, row: r, a: dayLabel(r.date, monthKey), b: WEEKDAYS[r.wd] }
    if (r.closed) lines.push({ ...base, type: 'closed', text: r.reason })
    else if (r.single) lines.push({ ...base, type: 'single' })
    else lines.push({ ...base, type: 'work' })
  }
  // numera as semanas (pra quebrar a pagina) e alterna as cores dos dias
  let semana = 0
  let dia = 0
  for (const l of lines) {
    l.week = semana
    if (l.type === 'weekend') semana++
    else l.zebra = dia++ % 2 === 1
  }
  // a 4ª semana comeca no verso da folha
  const virar = lines.find((l) => l.week === 3 && l.type !== 'weekend')
  if (virar) virar.pageBreak = true

  for (const l of lines) {
    if (l.type !== 'weekend') continue
    const sameMonth = l.days.every((d) => d.date.slice(0, 7) === monthKey)
    const dates = sameMonth ? l.days.map((d) => d.date.slice(8, 10)).join('/ ') : l.days.map((d) => short(d.date)).join(' / ')
    l.text = `${dates} - ${l.days.map((d) => WEEKDAYS[d.wd]).join('/ ')}`
  }

  return {
    title: state.settings.title?.trim() || DEFAULT_TITLE,
    subtitle: state.settings.subtitle?.trim() || '',
    monthText: `${MONTHS[m - 1].toLowerCase()}/ ${y}`,
    sheetName: `${MONTHS[m - 1]} ${y}`,
    start,
    end,
    left,
    right,
    lines,
    nameOf,
  }
}

// nomes de um turno separados por " / "
export const namesOf = (slots, nameOf) => slots.map((s) => nameOf(s.personId) || '—').join(' / ')

// tabela em texto (pra colar no Google Planilhas)
export function sheetToTSV(model) {
  const out = [[`${model.title.toUpperCase()} ${model.monthText}`]]
  if (model.subtitle) out.push([model.subtitle])
  out.push([])
  if (model.left.length || model.right.length) {
    out.push(['Servidores em férias e/ou Licenças'])
    const n = Math.max(model.left.length, model.right.length)
    for (let i = 0; i < n; i++) out.push([model.left[i]?.text || '', '', model.right[i]?.text || ''])
    out.push([])
  }
  out.push(['Data', 'Dia da semana', 'Manhã', 'Tarde'])
  for (const l of model.lines) {
    if (l.type === 'weekend') out.push([l.text])
    else if (l.type === 'closed') out.push([l.a, l.b, l.text])
    else if (l.type === 'single') out.push([l.a, l.b, namesOf(l.row.slots.dia, model.nameOf)])
    else out.push([l.a, l.b, namesOf(l.row.slots.manha, model.nameOf), namesOf(l.row.slots.tarde, model.nameOf)])
  }
  return out.map((r) => r.join('\t')).join('\n')
}
