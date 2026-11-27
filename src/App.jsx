import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { load, save, defaultState } from './lib/storage.js'
import { MONTHS, shiftMonth, currentMonthKey, periodOf } from './lib/dates.js'
import { buildSchedule, slotsOf } from './lib/schedule.js'
import { absenceInPeriod } from './lib/sheet.js'
import { TeamPanel, ClosuresPanel, AbsencesPanel } from './components/Panels.jsx'
import { SchedulePanel } from './components/Schedule.jsx'
import { SettingsPanel } from './components/Settings.jsx'
import { HelpDialog } from './components/Help.jsx'
import { saveBackup, readBackup, lastBackup } from './lib/backup.js'
import { IconBooks, IconPeople, IconCalendarX, IconSuitcase, IconSliders, IconChevronL, IconChevronR, IconSun, IconMoon, IconSparkle, IconCheck, IconHelp, IconSave, IconUpload } from './components/Icons.jsx'

// abas da preparacao
const TABS = [
  { id: 'equipe', label: 'Equipe', Icon: IconPeople },
  { id: 'fechado', label: 'Feriados', Icon: IconCalendarX },
  { id: 'ausencias', label: 'Ausências', Icon: IconSuitcase },
  { id: 'ajustes', label: 'Ajustes', Icon: IconSliders },
]

export default function App() {
  const [state, setState] = useState(load)
  const [tab, setTab] = useState('equipe')
  const [theme, setTheme] = useState(() => localStorage.getItem('escala-theme') || '')
  const [done, setDone] = useState(false)
  const scheduleRef = useRef(null)
  const fileRef = useRef(null)
  const [help, setHelp] = useState(false)
  const [backupDate, setBackupDate] = useState(lastBackup)

  // salva tudo no navegador
  useEffect(() => save(state), [state])

  // tema claro/escuro
  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme
    else delete document.documentElement.dataset.theme
    localStorage.setItem('escala-theme', theme)
  }, [theme])

  // copia o estado e altera a copia
  const update = useCallback((fn) => {
    setState((prev) => {
      const draft = structuredClone(prev)
      fn(draft)
      return draft
    })
  }, [])

  // troca todos os dados (importar backup ou apagar tudo)
  const replace = useCallback((data) => {
    const base = defaultState()
    setState({ ...base, ...data, settings: { ...base.settings, ...(data.settings || {}) } })
  }, [])

  // backup: salvar e abrir arquivo
  const doSave = () => {
    saveBackup(state)
    setBackupDate(lastBackup())
  }
  const doOpen = () => fileRef.current?.click()
  const onFile = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const data = await readBackup(f)
    if (!data) return alert('Este arquivo não é um backup da escala.')
    const temDados = state.people.length > 0
    if (temDados && !confirm('Abrir este backup vai substituir os dados atuais deste navegador. Continuar?')) return
    replace(data)
    setHelp(false)
  }

  const setMonth = (m) => {
    update((s) => (s.month = m))
    setDone(false)
  }

  // escala do mes e os numeros do topo
  const rows = useMemo(() => buildSchedule(state.month, state), [state])
  const stats = useMemo(() => {
    const open = rows.filter((r) => !r.closed)
    const slots = open.flatMap(slotsOf)
    const { start, end } = periodOf(state.month, state)
    return {
      people: state.people.filter((p) => p.active !== false).length,
      days: open.length,
      filled: slots.filter((s) => s.personId).length,
      total: slots.length,
      absences: state.absences.filter((a) => absenceInPeriod(a, start, end)).length,
    }
  }, [rows, state])

  const [y, m] = state.month.split('-').map(Number)
  const monthName = MONTHS[m - 1]
  const hasPeople = stats.people > 0
  const isDark = theme === 'dark' || (!theme && window.matchMedia?.('(prefers-color-scheme: dark)').matches)

  // botao principal: gera e mostra a escala
  const generate = () => {
    if (!hasPeople) {
      setTab('equipe')
      document.getElementById('novo-nome')?.focus()
      return
    }
    setDone(true)
    scheduleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // status de cada passo (mostra o check na aba)
  const stepDone = {
    equipe: hasPeople,
    fechado: state.closures.length > 0,
    ausencias: state.absences.length > 0,
  }

  return (
    <div className="page">
      <header className="topbar no-print">
        <div className="brand">
          <span className="brand-mark"><IconBooks width={20} height={20} /></span>
          <span className="brand-name">Escala de Reposição</span>
        </div>
        <div className="top-actions">
          <button className="btn ghost" onClick={() => setHelp(true)}><IconHelp /> Como usar</button>
          <button className="btn ghost" onClick={doSave} title="Baixa um arquivo com todos os dados, para guardar ou passar para outra pessoa"><IconSave /> Salvar backup</button>
          <button className="icon-btn" onClick={() => setTheme(isDark ? 'light' : 'dark')} aria-label="Alternar tema claro/escuro">
            {isDark ? <IconSun /> : <IconMoon />}
          </button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
      </header>

      <HelpDialog open={help} onClose={() => setHelp(false)} onSave={doSave} onOpen={doOpen} />

      <section className="hero no-print">
        <div className="hero-text">
          <h1>Escala de reposição de livros nas estantes</h1>
          <div className="hero-cta">
            <button className="btn cta" onClick={generate}>
              <IconSparkle /> {hasPeople ? `Gerar escala de ${monthName}` : 'Começar pela equipe'}
            </button>
            <div className="month-nav" aria-label="Mês da escala">
              <button className="icon-btn" onClick={() => setMonth(shiftMonth(state.month, -1))} aria-label="Mês anterior"><IconChevronL /></button>
              <span className="month-label">{monthName} <small>{y}</small></span>
              <button className="icon-btn" onClick={() => setMonth(shiftMonth(state.month, 1))} aria-label="Próximo mês"><IconChevronR /></button>
              {state.month !== currentMonthKey() && (
                <button className="link small" onClick={() => setMonth(currentMonthKey())}>hoje</button>
              )}
            </div>
          </div>
        </div>

        <dl className="hero-stats">
          <div><dt>pessoas no rodízio</dt><dd>{stats.people}</dd></div>
          <div><dt>dias com expediente</dt><dd>{stats.days}</dd></div>
          <div><dt>turnos preenchidos</dt><dd>{stats.filled}<small>/{stats.total}</small></dd></div>
          <div><dt>ausências no período</dt><dd>{stats.absences}</dd></div>
        </dl>
      </section>

      <main className="workspace">
        <aside className="card setup no-print">
          <div className="tabs" role="tablist" aria-label="Preparar a escala">
            {TABS.map(({ id, label, Icon }, i) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                className={`tab ${tab === id ? 'active' : ''}`}
                onClick={() => setTab(id)}
              >
                <span className="tab-icon">{stepDone[id] ? <IconCheck width={16} height={16} /> : <Icon width={16} height={16} />}</span>
                <span className="tab-label">{i < 3 && <small>{i + 1}</small>}{label}</span>
              </button>
            ))}
          </div>
          <div className="tab-body" role="tabpanel">
            {tab === 'equipe' && <TeamPanel state={state} update={update} />}
            {tab === 'fechado' && <ClosuresPanel state={state} update={update} />}
            {tab === 'ausencias' && <AbsencesPanel state={state} update={update} />}
            {tab === 'ajustes' && <SettingsPanel state={state} update={update} replace={replace} onSave={doSave} onOpen={doOpen} />}
          </div>
        </aside>

        <div ref={scheduleRef} className="schedule-col">
          <SchedulePanel state={state} rows={rows} update={update} done={done} stats={stats} goTo={setTab} onOpen={doOpen} onHelp={() => setHelp(true)} />
        </div>
      </main>

      <footer className="foot no-print">
        <span>
          Os dados ficam salvos neste navegador.{' '}
          {backupDate ? `Último backup: ${backupDate}.` : hasPeople ? 'Nenhum backup salvo ainda.' : ''}{' '}
          {hasPeople && <button className="link" onClick={doSave}>Salvar backup agora</button>}
        </span>
      </footer>
    </div>
  )
}
