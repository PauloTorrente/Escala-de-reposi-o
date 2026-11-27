import { buildSchedule } from './schedule.js'
import { sheetModel, namesOf } from './sheet.js'
import { downloadFile } from './storage.js'

// cores (mesmas do site)
const COR = {
  titulo: 'FFEDE6FF',
  tituloTexto: 'FF3B2A7A',
  cabecalho: 'FF6A48D6',
  borda: 'FFC9BEEB',
  fimDeSemana: 'FFFDF1E4', // mesmo fundo dos feriados
  feriado: 'FFFDF1E4',
  feriadoTexto: 'FF9A5A14',
  reduzida: 'FFF0EBFF',
  zebra: 'FFF8F5FF',
  cinza: 'FF6B6485',
}
const FONTE = 'Calibri'
const linha = { style: 'thin', color: { argb: COR.borda } }
const bordas = { top: linha, left: linha, bottom: linha, right: linha }
const fundo = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } })
const fonte = (extra = {}) => ({ name: FONTE, size: 11, ...extra })

// monta o Excel do ano todo, uma aba por mes
export function buildYearWorkbook(state, ExcelJS) {
  const year = state.month.slice(0, 4)
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Escala de Reposição'

  for (let m = 1; m <= 12; m++) {
    const key = `${year}-${String(m).padStart(2, '0')}`
    const st = { ...state, month: key }
    const model = sheetModel(key, st, buildSchedule(key, st))
    const ws = wb.addWorksheet(model.sheetName, {
      properties: { defaultRowHeight: 18 },
      views: [{ showGridLines: false }],
      pageSetup: {
        paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true,
        margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
      },
    })
    ws.columns = [{ width: 14 }, { width: 17 }, { width: 30 }, { width: 30 }]

    // titulo
    ws.mergeCells('A1:D1')
    const t = ws.getCell('A1')
    t.value = {
      richText: [
        { text: `${model.title.toUpperCase()} `, font: fonte({ bold: true, size: 13, color: { argb: COR.tituloTexto } }) },
        { text: model.monthText, font: fonte({ bold: true, size: 13, color: { argb: COR.cabecalho } }) },
        ...(model.subtitle ? [{ text: `\n${model.subtitle}`, font: fonte({ size: 10, color: { argb: COR.cinza } }) }] : []),
      ],
    }
    t.fill = fundo(COR.titulo)
    t.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    ws.getRow(1).height = model.subtitle ? 46 : 32

    // ausencias em duas colunas (manha | tarde)
    let r = 3
    ws.mergeCells(`A${r}:D${r}`)
    const ab = ws.getCell(`A${r}`)
    ab.value = 'Ausências de servidores'
    ab.font = fonte({ bold: true, color: { argb: COR.cabecalho } })
    ab.alignment = { horizontal: 'center' }
    r++
    const n = Math.max(model.left.length, model.right.length, 1)
    for (let i = 0; i < n; i++, r++) {
      ws.mergeCells(`A${r}:B${r}`)
      ws.mergeCells(`C${r}:D${r}`)
      ws.getCell(`A${r}`).value = model.left[i]?.text || (i === 0 && !model.right.length ? 'Ninguém neste período' : '')
      ws.getCell(`C${r}`).value = model.right[i]?.text || ''
      // altura da linha conforme o tamanho do texto (celula mesclada nao ajusta sozinha)
      const maior = Math.max((model.left[i]?.text || '').length, (model.right[i]?.text || '').length)
      ws.getRow(r).height = 16 * Math.max(1, Math.ceil(maior / 40))
      for (const c of ['A', 'C']) {
        ws.getCell(`${c}${r}`).font = fonte({ size: 10 })
        ws.getCell(`${c}${r}`).alignment = { vertical: 'middle', wrapText: true }
      }
    }
    r++

    // cabecalho da tabela
    const head = ws.getRow(r)
    head.values = ['Data', 'Dia da semana', 'Manhã', 'Tarde']
    head.height = 22
    head.eachCell((c) => {
      c.font = fonte({ bold: true, color: { argb: 'FFFFFFFF' } })
      c.alignment = { horizontal: 'center', vertical: 'middle' }
      c.fill = fundo(COR.cabecalho)
      c.border = bordas
    })
    ws.pageSetup.printTitlesRow = `${r}:${r}`
    r++

    // linhas da escala
    for (const l of model.lines) {
      const row = ws.getRow(r)
      let cor = null
      let estilo = fonte()
      if (l.type === 'weekend') {
        ws.mergeCells(`A${r}:D${r}`)
        row.getCell(1).value = l.text
        cor = COR.fimDeSemana
        estilo = fonte({ italic: true, color: { argb: COR.cinza } })
      } else {
        row.getCell(1).value = l.a
        row.getCell(2).value = l.b
        if (l.type === 'work') {
          row.getCell(3).value = namesOf(l.row.slots.manha, model.nameOf)
          row.getCell(4).value = namesOf(l.row.slots.tarde, model.nameOf)
        } else {
          ws.mergeCells(`C${r}:D${r}`)
          if (l.type === 'closed') {
            row.getCell(3).value = l.text
            cor = COR.feriado
          } else {
            row.getCell(3).value = `${namesOf(l.row.slots.dia, model.nameOf)} (dia todo)`
            cor = COR.reduzida
          }
        }
      }
      if (!cor && l.zebra) cor = COR.zebra
      for (let c = 1; c <= 4; c++) {
        const cell = row.getCell(c)
        cell.border = bordas
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
        cell.font = l.type === 'closed' && c >= 3 ? fonte({ bold: true, color: { argb: COR.feriadoTexto } }) : c === 1 && l.type !== 'weekend' ? fonte({ bold: true }) : estilo
        if (cor) cell.fill = fundo(cor)
      }
      // 3 semanas na frente, o resto no verso
      if (l.pageBreak) ws.getRow(r - 1).addPageBreak()
      r++
    }
  }
  return wb
}

// baixa o Excel do ano (a biblioteca so carrega quando clica)
export async function exportYearXLSX(state) {
  const { default: ExcelJS } = await import('exceljs')
  const buf = await buildYearWorkbook(state, ExcelJS).xlsx.writeBuffer()
  downloadFile(`Escala de reposição ${state.month.slice(0, 4)}.xlsx`, buf, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
}
