import { useMemo, useState } from 'react'
import { short, monthLabel } from '../lib/dates.js'
import { countAssignments, absenceFor, canWork } from '../lib/schedule.js'
import { sheetModel, sheetToTSV } from '../lib/sheet.js'
import { exportYearXLSX } from '../lib/excel.js'
import { IconCopy, IconDownload, IconPrint, IconRefresh, IconCheck, IconArrowR, IconBooks, IconUpload } from './Icons.jsx'

// tela da escala
export function SchedulePanel({ state, rows, update, done, stats, goTo, onOpen, onHelp }) {
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const [view, setView] = useState('tabela')
  const [editPeriod, setEditPeriod] = useState(false)
  const model = useMemo(() => sheetModel(state.month, state, rows), [state, rows])
  const counts = useMemo(() => countAssignments(rows), [rows])
  const { nameOf } = model
  const manualCount = Object.keys(state.overrides).filter((k) => k >= model.start && k.slice(0, 10) <= model.end).length
  const gaps = stats.total - stats.filled
  const customPeriod = !!state.periods?.[state.month]

  const setOverride = (key, value) =>
    update((s) => {
      if (value === '__auto') delete s.overrides[key]
      else s.overrides[key] = value
    })

  const resetMonth = () => {
    if (!confirm(`Desfazer as trocas manuais de ${monthLabel(state.month)}?`)) return
    update((s) => {
      for (const k of Object.keys(s.overrides)) if (k >= model.start && k.slice(0, 10) <= model.end) delete s.overrides[k]
    })
  }

  // muda o inicio/fim do periodo so deste mes
  const setPeriod = (field, value) =>
    update((s) => {
      s.periods ??= {}
      const cur = s.periods[s.month] || { start: model.start, end: model.end }
      s.periods[s.month] = { ...cur, [field]: value }
    })
  const resetPeriod = () => update((s) => delete s.periods[s.month])

  const copyTSV = async () => {
    try {
      await navigator.clipboard.writeText(sheetToTSV(model))
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      alert('Não foi possível copiar. Use o Excel.')
    }
  }

  const downloadExcel = async () => {
    setSaving(true)
    try {
      await exportYearXLSX(state)
    } finally {
      setSaving(false)
    }
  }

  // sem equipe ainda
  if (stats.people === 0) {
    return (
      <section className="card schedule empty-schedule">
        <span className="empty-mark"><IconBooks width={34} height={34} /></span>
        <h2>A escala aparece aqui</h2>
        <p>São três passos. Assim que tiver pelo menos uma pessoa, a tabela do mês já se monta sozinha.</p>
        <ol className="steps">
          <li><button className="link" onClick={() => goTo('equipe')}>Cadastre a equipe</button></li>
          <li><button className="link" onClick={() => goTo('fechado')}>Marque os dias sem expediente</button></li>
          <li><button className="link" onClick={() => goTo('ausencias')}>Registre férias e folgas</button></li>
        </ol>
        <div className="empty-backup">
          <p>Vai continuar uma escala que outra pessoa já começou?</p>
          <div className="btn-row">
            <button className="btn primary" onClick={onOpen}><IconUpload /> Abrir backup</button>
            <button className="btn" onClick={onHelp}>Como usar</button>
          </div>
        </div>
      </section>
    )
  }

  const absRows = Math.max(model.left.length, model.right.length)

  return (
    <section className="card schedule">
      <header className="schedule-head no-print">
        <div>
          <p className="eyebrow">Escala do mês</p>
          <h2>{monthLabel(state.month)}</h2>
          <div className="period">
            {editPeriod ? (
              <>
                <input type="date" value={model.start} onChange={(e) => e.target.value && setPeriod('start', e.target.value)} aria-label="Início do período" />
                <span>a</span>
                <input type="date" value={model.end} min={model.start} onChange={(e) => e.target.value && setPeriod('end', e.target.value)} aria-label="Fim do período" />
                {customPeriod && <button className="link small" onClick={resetPeriod}>padrão</button>}
                <button className="link small" onClick={() => setEditPeriod(false)}>ok</button>
              </>
            ) : (
              <>
                <span>Período: {short(model.start)} a {short(model.end)}{customPeriod ? ' (ajustado)' : ''}</span>
                <button className="link small" onClick={() => setEditPeriod(true)}>ajustar</button>
              </>
            )}
          </div>
        </div>
        <div className="btn-row">
          <button className="btn" onClick={copyTSV} title="Cole direto no Google Planilhas">
            {copied ? <IconCheck /> : <IconCopy />} {copied ? 'Copiado' : 'Copiar'}
          </button>
          <button className="btn" onClick={downloadExcel} disabled={saving} title={`Excel com uma aba por mês de ${state.month.slice(0, 4)}`}>
            <IconDownload /> {saving ? 'Gerando…' : `Excel ${state.month.slice(0, 4)}`}
          </button>
          <button className="btn primary" onClick={() => window.print()}><IconPrint /> Imprimir</button>
        </div>
      </header>

      {done && (
        <div className="done-banner no-print" role="status">
          <span className="done-icon"><IconCheck /></span>
          <div>
            <strong>Escala pronta.</strong> {stats.days} dias e {stats.filled} turnos preenchidos
            {stats.absences > 0 ? `, ${stats.absences} ausência(s) respeitada(s)` : ''}.
            {gaps > 0 ? ` ${gaps} turno(s) ficaram sem ninguém disponível.` : ''}
          </div>
        </div>
      )}

      <div className="schedule-bar no-print">
        <div className="seg" role="tablist" aria-label="Visualização">
          <button role="tab" aria-selected={view === 'tabela'} className={view === 'tabela' ? 'on' : ''} onClick={() => setView('tabela')}>Tabela</button>
          <button role="tab" aria-selected={view === 'resumo'} className={view === 'resumo' ? 'on' : ''} onClick={() => setView('resumo')}>Quem fez quanto</button>
        </div>
        <span className="muted small">
          {manualCount > 0 ? (
            <>{manualCount} troca(s) manual(is) · <button className="link" onClick={resetMonth}><IconRefresh width={13} height={13} /> desfazer</button></>
          ) : (
            'Clique num nome para trocar'
          )}
        </span>
      </div>

      {view === 'resumo' ? (
        <Balance people={state.people} counts={counts} />
      ) : (
        <>
          <div className="print-head">
            <span className="print-mark"><IconBooks width={20} height={20} /></span>
            <div>
              <h1>{model.title} <span>{model.monthText}</span></h1>
              <p>{model.subtitle ? `${model.subtitle} · ` : ''}Período: {short(model.start)} a {short(model.end)}</p>
            </div>
          </div>

          {absRows > 0 && (
            <div className="absent-box">
              <h3>Servidores em férias e/ou licenças</h3>
              <div className="absent-cols">
                <ul>{model.left.map((a) => <li key={a.id}>{a.text}</li>)}</ul>
                <ul>{model.right.map((a) => <li key={a.id}>{a.text}</li>)}</ul>
              </div>
            </div>
          )}

          <div className="table-wrap">
            <table className="ledger">
              <thead>
                <tr><th>Data</th><th>Dia da semana</th><th>Manhã</th><th>Tarde</th></tr>
              </thead>
              <tbody>
                {model.lines.map((l) => {
                  const extra = `${l.zebra ? ' zebra' : ''}${l.pageBreak ? ' page-break' : ''}`
                  if (l.type === 'weekend') {
                    return <tr key={l.key} className="weekend"><td colSpan={4}>{l.text}</td></tr>
                  }
                  if (l.type === 'closed') {
                    return (
                      <tr key={l.key} className={`holiday${extra}`}>
                        <td className="date">{l.a}</td>
                        <td className="wd">{l.b}</td>
                        <td colSpan={2}><span className="closed-tag">{l.text}</span></td>
                      </tr>
                    )
                  }
                  if (l.type === 'single') {
                    return (
                      <tr key={l.key} className={`single${extra}`}>
                        <td className="date">{l.a}</td>
                        <td className="wd">{l.b}</td>
                        <td colSpan={2} className="single-cell">
                          {l.row.slots.dia.map((slot) => (
                            <SlotPicker key={slot.key} slot={slot} date={l.row.date} shift="dia" state={state} nameOf={nameOf} onChange={setOverride} />
                          ))}
                          <span className="single-note no-print">{l.row.reason || 'Escala reduzida'} · dia todo</span>
                        </td>
                      </tr>
                    )
                  }
                  return (
                    <tr key={l.key} className={extra.trim()}>
                      <td className="date">{l.a}</td>
                      <td className="wd">{l.b}</td>
                      {['manha', 'tarde'].map((s) => (
                        <td key={s}>
                          {l.row.slots[s].map((slot) => (
                            <SlotPicker key={slot.key} slot={slot} date={l.row.date} shift={s} state={state} nameOf={nameOf} onChange={setOverride} />
                          ))}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="print-foot">
        <span className="ex-libris"></span>
        <span>Escala de Reposição · {model.sheetName}</span>
      </div>

      {gaps > 0 && view === 'tabela' && (
        <button className="gap-hint no-print" onClick={() => goTo('equipe')}>
          {gaps} turno(s) sem ninguém disponível. Revise os turnos da equipe <IconArrowR width={16} height={16} />
        </button>
      )}
    </section>
  )
}

// nome clicavel pra trocar a pessoa
function SlotPicker({ slot, date, shift, state, nameOf, onChange }) {
  const name = nameOf(slot.personId)
  return (
    <label className={`slot ${slot.manual ? 'manual' : ''} ${slot.personId ? '' : 'gap'}`}>
      <span className="slot-name">{name || 'ninguém disponível'}</span>
      <select value={slot.manual ? slot.personId || '' : '__auto'} onChange={(e) => onChange(slot.key, e.target.value)} aria-label={`Trocar ${shift} de ${short(date)}`}>
        <option value="__auto">Automático{!slot.manual && name ? ` (${name})` : ''}</option>
        {state.people.filter((p) => p.active !== false).map((p) => {
          const abs = absenceFor(p.id, date, state.absences)
          const ok = canWork(p, date, shift, state.absences)
          return <option key={p.id} value={p.id}>{p.name}{abs ? ` (${abs.type.toLowerCase()})` : ok ? '' : ' (fora do turno)'}</option>
        })}
        <option value="">Deixar vazio</option>
      </select>
    </label>
  )
}

// barras de quantas vezes cada um foi
function Balance({ people, counts }) {
  const list = people.filter((p) => p.active !== false)
  const total = (c) => c.manha + c.tarde + c.dia
  const max = Math.max(1, ...list.map((p) => total(counts[p.id] || { manha: 0, tarde: 0, dia: 0 })))
  return (
    <div className="balance-wrap">
      <p className="legend"><span className="key m" /> manhã <span className="key t" /> tarde <span className="key d" /> dia todo</p>
      <ul className="balance">
        {list.map((p) => {
          const c = counts[p.id] || { manha: 0, tarde: 0, dia: 0 }
          return (
            <li key={p.id}>
              <span className="b-name">{p.name}</span>
              <span className="b-bar" aria-hidden>
                <span className="b-m" style={{ width: `${(c.manha / max) * 100}%` }} />
                <span className="b-t" style={{ width: `${(c.tarde / max) * 100}%` }} />
                <span className="b-d" style={{ width: `${(c.dia / max) * 100}%` }} />
              </span>
              <span className="b-num">{total(c)}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

