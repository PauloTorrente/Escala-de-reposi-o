import { WEEKDAYS_SHORT } from '../lib/dates.js'
import { defaultState } from '../lib/storage.js'
import { TabIntro } from './Panels.jsx'
import { IconDownload, IconUpload, IconTrash } from './Icons.jsx'

// tela de ajustes e backup
export function SettingsPanel({ state, update, replace, onSave, onOpen }) {
  const set = (k, v) => update((s) => (s.settings[k] = v))
  const st = state.settings

  const wipe = () => {
    if (confirm('Apagar TODOS os dados? Isso não pode ser desfeito.')) replace(defaultState())
  }

  return (
    <>
      <TabIntro title="Ajustes">Só mexa aqui se precisar. O padrão já funciona para a maioria das bibliotecas.</TabIntro>

      <div className="form-grid">
        <label className="span">Título na impressão
          <input value={st.title} onChange={(e) => set('title', e.target.value)} placeholder="Ex.: Biblioteca Setorial · Escala de reposição" />
        </label>
        <label className="span">Subtítulo
          <input value={st.subtitle} onChange={(e) => set('subtitle', e.target.value)} placeholder="Opcional" />
        </label>

        <div className="span field">
          <span className="field-label">A biblioteca abre</span>
          <div className="chips">
            {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
              <label key={wd} className="chip-toggle">
                <input
                  type="checkbox"
                  checked={st.openWeekdays.includes(wd)}
                  onChange={(e) => set('openWeekdays', e.target.checked ? [...st.openWeekdays, wd] : st.openWeekdays.filter((x) => x !== wd))}
                />
                <span>{WEEKDAYS_SHORT[wd]}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="span field">
          <span className="field-label">Período de cada escala</span>
          <div className="seg full-seg" role="radiogroup" aria-label="Período de cada escala">
            <button type="button" role="radio" aria-checked={st.periodMode !== 'mes'} className={st.periodMode !== 'mes' ? 'on' : ''} onClick={() => set('periodMode', 'semanas')}>Semanas completas</button>
            <button type="button" role="radio" aria-checked={st.periodMode === 'mes'} className={st.periodMode === 'mes' ? 'on' : ''} onClick={() => set('periodMode', 'mes')}>Dia 1 ao último dia</button>
          </div>
          <small>Semanas completas: a escala começa na 1ª segunda-feira do mês e vai até o domingo antes da 1ª segunda do mês seguinte.</small>
        </div>

        <label>Pessoas por turno
          <input type="number" min={1} max={4} value={st.perShift} onChange={(e) => set('perShift', Math.min(4, Math.max(1, Number(e.target.value) || 1)))} />
        </label>
        <label>Rodízio desde
          <input type="month" value={st.rotationStart} onChange={(e) => set('rotationStart', e.target.value)} />
        </label>
        <label className="switch span">
          <input type="checkbox" checked={st.allowDouble} onChange={(e) => set('allowDouble', e.target.checked)} />
          <span>Se faltar gente, a mesma pessoa pode fazer manhã e tarde</span>
        </label>
      </div>

      <h3 className="list-title">Backup</h3>
      <p className="muted">Os dados ficam só neste navegador. Salve um backup para guardar ou para outra pessoa abrir no computador dela.</p>
      <div className="btn-row">
        <button className="btn" onClick={onSave}><IconDownload /> Salvar backup</button>
        <button className="btn" onClick={onOpen}><IconUpload /> Abrir backup</button>
        <button className="btn danger" onClick={wipe}><IconTrash /> Apagar tudo</button>
      </div>
    </>
  )
}
