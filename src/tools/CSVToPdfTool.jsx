import React, { useState, useRef } from 'react'
import Papa from 'papaparse'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'
import { AlertTriangle, ClipboardPaste, Download, Eraser } from 'lucide-react'
import FilenameInput from '../components/FilenameInput'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { getOutputFilename } from '../utils/fileHelpers'
import UniversalBatchProcessor from '../components/UniversalBatchProcessor'

function parseCSV(fileOrText) {
  return new Promise((resolve, reject) => {
    if (typeof fileOrText === 'string') {
      const res = Papa.parse(fileOrText.trim(), { header: false })
      resolve(res.data)
    } else {
      Papa.parse(fileOrText, {
        complete: (res) => resolve(res.data),
        error: (err) => reject(err),
      })
    }
  })
}

export default function CSVToPdfTool() {
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)
  const previewRef = useRef(null)
  const [outputFileName, setOutputFileName] = useState('table')
  const [batchMode, setBatchMode] = useState(false)

  async function handleFiles(files) {
    setError(null)
    const f = files?.[0]
    if (!f) return
    try {
      const data = await parseCSV(f)
      setRows(data)
    } catch (err) {
      setError('Failed to parse CSV')
    }
  }

  async function handlePasteText() {
    try {
      const text = await navigator.clipboard.readText()
      const data = await parseCSV(text)
      setRows(data)
    } catch (err) {
      setError('Failed to parse pasted CSV')
    }
  }

  async function processBatchFile(file) {
    const data = await parseCSV(file)

    const table = document.createElement('table')
    const tbody = document.createElement('tbody')
    data.forEach(row => {
      const tr = document.createElement('tr')
      row.forEach(cell => {
        const td = document.createElement('td')
        td.textContent = cell
        td.style.border = '1px solid #ddd'
        td.style.padding = '8px'
        tr.appendChild(td)
      })
      tbody.appendChild(tr)
    })
    table.appendChild(tbody)
    table.style.borderCollapse = 'collapse'
    table.style.width = '100%'

    const wrapper = document.createElement('div')
    wrapper.style.position = 'absolute'
    wrapper.style.left = '-9999px'
    wrapper.appendChild(table)
    document.body.appendChild(wrapper)

    try {
      const canvas = await html2canvas(table, { scale: 2 })
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'pt', 'a4')
      const imgProps = pdf.getImageProperties(imgData)
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
      const pdfBlob = pdf.output('blob')
      return pdfBlob
    } finally {
      document.body.removeChild(wrapper)
    }
  }

  async function exportPdf() {
    if (!previewRef.current) return
    const node = previewRef.current
    const canvas = await html2canvas(node, { scale: 2 })
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF('p', 'pt', 'a4')
    const imgProps = pdf.getImageProperties(imgData)
    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
    pdf.save(getOutputFilename(outputFileName, 'table'))
  }

  return (
    <ToolLayout title="CSV to PDF" description="Convert a CSV table into a printable PDF document.">
      <div className="mx-auto max-w-4xl space-y-5">
        <div>
          <button
            type="button"
            onClick={() => setBatchMode(!batchMode)}
            aria-pressed={batchMode}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${batchMode ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'border border-border bg-card text-foreground hover:border-primary/40'}`}
          >
            {batchMode ? 'Switch to Single Mode' : 'Switch to Batch Mode'}
          </button>
        </div>

        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
          </div>
        )}

        {batchMode ? (
          <UniversalBatchProcessor
            accept=".csv,text/csv"
            processFile={processBatchFile}
            outputNameSuffix=""
            taskName="Convert CSV to PDF"
          />
        ) : (
          <>
            <FileDropZone onFiles={handleFiles} accept=".csv,text/csv" title="Upload CSV" subtitle="or paste CSV content from your clipboard" hint="First row is treated as data — no header detection" />

            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={handlePasteText} className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground transition hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <ClipboardPaste className="h-4 w-4" /> Paste CSV from clipboard
              </button>
              <button type="button" onClick={() => { setRows([]); setError(null) }} className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Eraser className="h-4 w-4" /> Clear
              </button>
            </div>

            {rows && rows.length > 0 && (
              <>
                <FilenameInput
                  value={outputFileName}
                  onChange={(e) => setOutputFileName(e.target.value)}
                  disabled={false}
                  placeholder="table"
                />
                <button type="button" onClick={exportPdf} disabled={!rows || rows.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Download className="h-4 w-4" /> Export to PDF
                </button>
              </>
            )}

            {rows && rows.length > 0 && (
              <div className="overflow-auto rounded-2xl border border-border bg-card p-4">
                <div ref={previewRef} style={{ background: '#ffffff', color: '#111111' }} className="inline-block min-w-full p-2">
                  <table style={{ borderCollapse: 'collapse' }} className="w-full text-sm">
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={i}>
                          {r.map((c, j) => (
                            <td key={j} style={{ border: '1px solid #dddddd', padding: '8px' }}>{c}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ToolLayout>
  )
}
