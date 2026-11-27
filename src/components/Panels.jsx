import { useState } from 'react'
import { WEEKDAYS_SHORT, nationalHolidays, rangeLabel, daysLabel, periodOf } from '../lib/dates.js'
import { ABSENCE_TYPES, CLOSURE_KINDS } from '../lib/schedule.js'
import { absenceInPeriod } from '../lib/sheet.js'
import { uid } from '../lib/storage.js'
import { IconPlus, IconTrash, IconSparkle, IconDots } from './Icons.jsx'

// titulo e explicacao de cada aba
export function TabIntro({ title, children, aside }) {
  return (
    <div className="tab-intro">
      <div>
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
      {aside}
    </div>
  )
}

function Empty({ children }) {
  return <p className="empty">{children}</p>
}

// tela da equipe
export function TeamPanel({ state, update }) {
  const [name, setName] = useState('')
  const [open, setOpen] = useState(null)

  const add = (e) => {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    update((s) => {
      s.people.push({ id: uid(), name: n, shifts: { manha: true, tarde: true }, weekdays: null, active: true })
    })
    setName('')
  }
  const edit = (id, fn) => update((s) => fn(s.people.find((p) => p.id === id)))
  const move = (i, d) =>
    update((s) => {
      const j = i + d
      if (j < 0 || j >= s.people.length) return
      ;[s.people[i], s.people[j]] = [s.people[j], s.people[i]]
    })
  const remove = (id) => {
    if (!confirm('Remover esta pessoa? As ausências dela também serão apagadas.')) return
    update((s) => {
      s.people = s.people.filter((p) => p.id !== id)
      s.absences = s.absences.filter((a) => a.personId !== id)
      for (const k of Object.keys(s.overrides)) if (s.overrides[k] === id) delete s.overrides[k]
    })
  }

  return (
    <>
      <TabIntro title="Quem participa">A ordem da lista é a ordem do rodízio. M e T são os turnos que a pessoa pode fazer.</TabIntro>

      <form className="add-row" onSubmit={add}>
        <input id="novo-nome" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da pessoa" aria-label="Nome da pessoa" />
        <button className="btn primary" type="submit" aria-label="Adicionar pessoa"><IconPlus /> Adicionar</button>
      </form>

      {state.people.length === 0 ? (
        <Empty>Ninguém cadastrado ainda. Digite o primeiro nome acima.</Empty>
      ) : (
        <ol className="people">
          {state.people.map((p, i) => (
            <li key={p.id} className={p.active === false ? 'off' : ''}>
              <div className="person-row">
                <span className="spine" style={{ '--h': (i * 47) % 70 }} aria-hidden />
                <input className="name-input" value={p.name} onChange={(e) => edit(p.id, (x) => (x.name = e.target.value))} aria-label="Nome" />
                {[['manha', 'M', 'Manhã'], ['tarde', 'T', 'Tarde']].map(([k, l, full]) => (
                  <label key={k} className="mini-toggle" title={full}>
                    <input type="checkbox" checked={!!p.shifts[k]} onChange={(e) => edit(p.id, (x) => (x.shifts[k] = e.target.checked))} />
                    <span>{l}</span>
                  </label>
                ))}
                <button className={`icon-btn sm ${open === p.id ? 'on' : ''}`} onClick={() => setOpen(open === p.id ? null : p.id)} aria-label="Mais opções" aria-expanded={open === p.id}>
                  <IconDots width={18} height={18} />
                </button>
              </div>

              {open === p.id && (
                <div className="person-more">
                  <span className="more-label">Dias em que trabalha</span>
                  <div className="chips">
                    {[1, 2, 3, 4, 5, 6].map((wd) => {
                      const on = !p.weekdays || p.weekdays.includes(wd)
                      return (
                        <label key={wd} className="chip-toggle">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={(e) =>
                              edit(p.id, (x) => {
                                const set = new Set(x.weekdays || [0, 1, 2, 3, 4, 5, 6])
                                e.target.checked ? set.add(wd) : set.delete(wd)
                                x.weekdays = set.size === 7 ? null : [...set].sort()
                              })
                            }
                          />
                          <span>{WEEKDAYS_SHORT[wd]}</span>
                        </label>
                      )
                    })}
                  </div>
                  <div className="more-actions">
                    <label className="switch">
                      <input type="checkbox" checked={p.active !== false} onChange={(e) => edit(p.id, (x) => (x.active = e.target.checked))} />
                      <span>No rodízio</span>
                    </label>
                    <span className="grow" />
                    <button className="icon-btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir na ordem">↑</button>
                    <button className="icon-btn sm" onClick={() => move(i, 1)} disabled={i === state.people.length - 1} aria-label="Descer na ordem">↓</button>
                    <button className="icon-btn sm danger" onClick={() => remove(p.id)} aria-label="Remover pessoa"><IconTrash width={16} height={16} /></button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

// tela dos dias fechados
export function ClosuresPanel({ state, update }) {
  const [form, setForm] = useState({ start: '', end: '', reason: '', kind: 'fechado' })
  const year = Number(state.month.slice(0, 4))
  const { start, end } = periodOf(state.month, state)
  const list = state.closures.filter((c) => absenceInPeriod(c, start, end))
  const others = state.closures.length - list.length

  const add = (e) => {
    e.preventDefault()
    if (!form.start) return
    const end = form.end && form.end >= form.start ? form.end : form.start
    update((s) => {
      const fallback = form.kind === 'unico' ? 'Escala reduzida' : 'Sem expediente'
      s.closures.push({ id: uid(), start: form.start, end, reason: form.reason.trim() || fallback, kind: form.kind })
      s.closures.sort((a, b) => a.start.localeCompare(b.start))
    })
    setForm({ ...form, start: '', end: '', reason: '' })
  }

  // adiciona os feriados nacionais que ainda nao estao na lista
  const addHolidays = () => {
    // inclui o 1º de janeiro do ano seguinte (entra na escala de dezembro)
    const lista = [...nationalHolidays(year), nationalHolidays(year + 1)[0]]
    const novos = lista.filter((h) => !state.closures.some((c) => c.start <= h.date && c.end >= h.date))
    if (!novos.length) return alert(`Os feriados nacionais de ${year} já estão na lista.`)
    if (!confirm(`Adicionar ${novos.length} feriados e pontos facultativos de ${year}? Dá para apagar os que não valem para vocês.`)) return
    update((s) => {
      for (const h of novos) s.closures.push({ id: uid(), start: h.date, end: h.date, reason: h.reason, kind: 'fechado' })
      s.closures.sort((a, b) => a.start.localeCompare(b.start))
    })
  }

  return (
    <>
      <TabIntro title="Dias especiais">Feriados e pontos facultativos, ou dias de escala reduzida (uma pessoa só no dia todo, como no fim do ano). Sábado e domingo já ficam de fora.</TabIntro>

      <button className="btn soft full" onClick={addHolidays}><IconSparkle /> Adicionar feriados nacionais de {year}</button>

      <form className="form-grid" onSubmit={add}>
        <div className="span seg full-seg" role="radiogroup" aria-label="Tipo de dia">
          {CLOSURE_KINDS.map((k) => (
            <button type="button" key={k.id} role="radio" aria-checked={form.kind === k.id} className={form.kind === k.id ? 'on' : ''} onClick={() => setForm({ ...form, kind: k.id })}>
              {k.id === 'fechado' ? 'Sem expediente' : 'Escala reduzida'}
            </button>
          ))}
        </div>
        <label>De<input type="date" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} required /></label>
        <label>Até<input type="date" value={form.end} min={form.start} onChange={(e) => setForm({ ...form, end: e.target.value })} /></label>
        <label className="span">Motivo<input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder={form.kind === 'unico' ? 'Ex.: Recesso de fim de ano' : 'Ex.: Feriado municipal, ponto facultativo'} /></label>
        <button className="btn primary span" type="submit"><IconPlus /> Adicionar</button>
      </form>

      <h3 className="list-title">Neste período</h3>
      {list.length === 0 ? (
        <Empty>Nenhum dia especial neste período.</Empty>
      ) : (
        <ul className="list">
          {list.map((c) => (
            <li key={c.id}>
              <span className={`stamp ${c.kind === 'unico' ? 'alt' : ''}`} title={c.kind === 'unico' ? 'Escala reduzida' : 'Sem expediente'}>{rangeLabel(c.start, c.end)}</span>
              <input className="inline-input" value={c.reason} onChange={(e) => update((s) => (s.closures.find((x) => x.id === c.id).reason = e.target.value))} aria-label="Motivo" />
              <button className="icon-btn sm danger" onClick={() => update((s) => (s.closures = s.closures.filter((x) => x.id !== c.id)))} aria-label="Remover"><IconTrash width={16} height={16} /></button>
            </li>
          ))}
        </ul>
      )}
      {others > 0 && <p className="muted">+ {others} em outros períodos</p>}
    </>
  )
}

// tela de ferias e folgas
export function AbsencesPanel({ state, update }) {
  const [form, setForm] = useState({ personId: '', type: 'Férias', start: '', end: '', note: '' })
  const [mode, setMode] = useState('periodo')
  const [days, setDays] = useState([])
  const [day, setDay] = useState('')
  const people = state.people
  const nameOf = (id) => people.find((p) => p.id === id)?.name || '(removido)'
  const { start, end } = periodOf(state.month, state)
  const list = state.absences.filter((a) => absenceInPeriod(a, start, end))
  const others = state.absences.length - list.length

  const add = (e) => {
    e.preventDefault()
    if (!form.personId) return
    let item
    if (mode === 'dias') {
      const all = days
      if (!all.length) return
      item = { ...form, start: all[0], end: all[all.length - 1], days: all }
    } else {
      if (!form.start) return
      item = { ...form, end: form.end && form.end >= form.start ? form.end : form.start }
    }
    update((s) => {
      s.absences.push({ id: uid(), ...item, note: form.note.trim() })
      s.absences.sort((a, b) => a.start.localeCompare(b.start))
    })
    setForm({ ...form, start: '', end: '', note: '' })
    setDays([])
    setDay('')
  }

  return (
    <>
      <TabIntro title="Férias, licenças e folgas">Quem estiver fora é pulado nesses dias e não perde a vez.</TabIntro>

      {people.length === 0 ? (
        <Empty>Cadastre a equipe primeiro.</Empty>
      ) : (
        <form className="form-grid" onSubmit={add}>
          <label>Pessoa
            <select value={form.personId} onChange={(e) => setForm({ ...form, personId: e.target.value })} required>
              <option value="">Escolha…</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label>Tipo
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {ABSENCE_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <div className="span seg full-seg" role="radiogroup" aria-label="Quando">
            <button type="button" role="radio" aria-checked={mode === 'periodo'} className={mode === 'periodo' ? 'on' : ''} onClick={() => setMode('periodo')}>Período</button>
            <button type="button" role="radio" aria-checked={mode === 'dias'} className={mode === 'dias' ? 'on' : ''} onClick={() => setMode('dias')}>Dias soltos</button>
          </div>
          {mode === 'periodo' ? (
            <>
              <label>De<input type="date" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} required /></label>
              <label>Até<input type="date" value={form.end} min={form.start} onChange={(e) => setForm({ ...form, end: e.target.value })} /></label>
            </>
          ) : (
            <div className="span field">
              <span className="field-label">Escolha cada dia (ex.: folga eleitoral 12, 13, 16 e 17)</span>
              <input
                type="date"
                value={day}
                onChange={(e) => {
                  const v = e.target.value
                  // ao escolher a data ela ja entra na lista
                  if (v && /^\d{4}-/.test(v) && v.slice(0, 4) > '1999') {
                    if (!days.includes(v)) setDays([...days, v].sort())
                    setDay('')
                  } else setDay(v)
                }}
                aria-label="Escolher dia"
              />
              {days.length > 0 && (
                <div className="chips">
                  {days.map((d) => (
                    <button type="button" key={d} className="day-chip" onClick={() => setDays(days.filter((x) => x !== d))} aria-label={`Tirar ${d}`}>{d.slice(8, 10)}/{d.slice(5, 7)} ×</button>
                  ))}
                </div>
              )}
            </div>
          )}
          <label className="span">Observação<input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Opcional" /></label>
          <button className="btn primary span" type="submit"><IconPlus /> Registrar ausência</button>
        </form>
      )}

      <h3 className="list-title">Neste período</h3>
      {list.length === 0 ? (
        <Empty>Ninguém ausente neste período.</Empty>
      ) : (
        <ul className="list">
          {list.map((a) => (
            <li key={a.id}>
              <span className="stamp">{a.days?.length ? daysLabel(a.days) : rangeLabel(a.start, a.end)}</span>
              <span className="grow"><strong>{nameOf(a.personId)}</strong> <span className="muted">· {a.type}{a.note ? ` · ${a.note}` : ''}</span></span>
              <button className="icon-btn sm danger" onClick={() => update((s) => (s.absences = s.absences.filter((x) => x.id !== a.id)))} aria-label="Remover"><IconTrash width={16} height={16} /></button>
            </li>
          ))}
        </ul>
      )}
      {others > 0 && <p className="muted">+ {others} em outros períodos</p>}
    </>
  )
}
