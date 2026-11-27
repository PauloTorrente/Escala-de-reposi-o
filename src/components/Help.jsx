import { useEffect, useRef } from 'react'
import { IconClose, IconSave, IconUpload } from './Icons.jsx'

// janela "Como usar" (pensada pra quem nunca usou, ex.: substituta)
export function HelpDialog({ open, onClose, onSave, onOpen }) {
  const ref = useRef(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog ref={ref} className="help" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <header className="help-head">
        <h2>Como usar</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Fechar"><IconClose /></button>
      </header>

      <div className="help-body">
        <section>
          <h3>Gerar a escala do mês</h3>
          <ol>
            <li>Escolha o mês no topo da página, com as setas ‹ ›.</li>
            <li>Em <b>Equipe</b>, confira quem participa e o turno de cada pessoa (<b>M</b> = manhã, <b>T</b> = tarde).</li>
            <li>Em <b>Feriados</b>, confira os dias sem expediente do mês. Feriados locais e pontos facultativos são adicionados à mão.</li>
            <li>Em <b>Ausências</b>, registre férias, licenças e folgas. Quem estiver ausente é pulado e não perde a vez.</li>
            <li>Clique em <b>Gerar escala</b>. A tabela à direita mostra o resultado.</li>
            <li>Para entregar: <b>Imprimir</b> (ou salvar em PDF), <b>Excel</b> (o ano todo, uma aba por mês) ou <b>Copiar</b> (para colar no Google Planilhas).</li>
          </ol>
        </section>

        <section>
          <h3>Ajustes rápidos</h3>
          <ul>
            <li>Para trocar uma pessoa num dia, clique no nome dela na tabela e escolha outra. Para voltar ao automático, escolha “Automático”.</li>
            <li>A escala vai por semanas completas (de segunda a domingo). Se um mês precisar começar ou terminar em outro dia, use <b>ajustar</b> ao lado do período.</li>
            <li>No fim do ano, use <b>Feriados → Recesso de Fim de Ano</b> para os dias com uma pessoa só no dia todo.</li>
          </ul>
        </section>

        <section className="help-backup">
          <h3>Passar para outra pessoa ou outro computador</h3>
          <p>Os dados ficam salvos só neste navegador. Para outra pessoa continuar de onde parou:</p>
          <ol>
            <li>Aqui, clique em <b>Salvar backup</b>. Um arquivo <code>.json</code> vai para a pasta Downloads.</li>
            <li>Envie esse arquivo para a pessoa (e-mail, pendrive, pasta compartilhada).</li>
            <li>No computador dela, abra o site e clique em <b>Abrir backup</b>.</li>
          </ol>
          <div className="btn-row">
            <button className="btn primary" onClick={onSave}><IconSave /> Salvar backup</button>
            <button className="btn" onClick={onOpen}><IconUpload /> Abrir backup</button>
          </div>
        </section>
      </div>
    </dialog>
  )
}
