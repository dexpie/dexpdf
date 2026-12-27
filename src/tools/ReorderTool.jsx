import React, { useState, useRef, useEffect } from 'react'
import { PDFDocument } from 'pdf-lib'
import { AlertTriangle, CheckCircle, Download, RotateCcw, X } from 'lucide-react'
import FilenameInput from '../components/FilenameInput'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { getOutputFilename, getDefaultFilename } from '../utils/fileHelpers'
import { configurePdfWorker } from '../utils/pdfWorker'

configurePdfWorker()

function move(arr, from, to) { const a = arr.slice(); const v = a.splice(from, 1)[0]; a.splice(to, 0, v); return a }

export default function ReorderTool() {
  const [file, setFile] = useState(null)
  const [pages, setPages] = useState([]) // {thumb, idx}
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [outputFileName, setOutputFileName] = useState('')
  const errorRef = useRef(null)
  const successRef = useRef(null)
  useEffect(() => { if (errorMsg && errorRef.current) errorRef.current.focus() }, [errorMsg])
  useEffect(() => { if (successMsg && successRef.current) successRef.current.focus() }, [successMsg])

  const reset = () => { setFile(null); setPages([]); setErrorMsg(''); setSuccessMsg('') }

  async function loadFiles(files) {
    setErrorMsg(''); setSuccessMsg('')
    const f = files?.[0]
    if (!f) return
    setFile(f); setPages([])
    setOutputFileName(getDefaultFilename(f, '_reordered'))
    setBusy(true)
    try {
      const data = await f.arrayBuffer()
      const pdfjs = await import('pdfjs-dist')
      const pdf = await pdfjs.getDocument({ data }).promise
      const out = []
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: 0.35 })
        const canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        const ctx = canvas.getContext('2d')
        await page.render({ canvasContext: ctx, viewport }).promise
        out.push({ thumb: canvas.toDataURL('image/png'), idx: i - 1 })
      }
      setPages(out)
      setSuccessMsg('PDF loaded successfully.')
    } catch (err) {
      setErrorMsg('Failed to load PDF: ' + (err.message || err))
      console.error(err)
    }
    setBusy(false)
  }

  function onDragStart(e, idx) { e.dataTransfer.setData('text/plain', idx) }
  function onDrop(e, idx) { e.preventDefault(); const from = parseInt(e.dataTransfer.getData('text/plain'), 10); setPages(p => move(p, from, idx)) }

  async function exportPdf() {
    if (!file) { setErrorMsg('Please select a PDF file first.'); return }
    setErrorMsg(''); setSuccessMsg('')
    setBusy(true)
    try {
      const bytes = await file.arrayBuffer()
      const src = await PDFDocument.load(bytes)
      const out = await PDFDocument.create()
      const order = pages.map(p => p.idx)
      const copied = await out.copyPages(src, order)
      copied.forEach(p => out.addPage(p))
      const outBytes = await out.save()
      const blob = new Blob([outBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = getOutputFilename(outputFileName, file.name.replace(/\.pdf$/i, '') + '_reordered'); a.click(); URL.revokeObjectURL(url)
      setSuccessMsg('Success! PDF exported and downloaded.')
    } catch (err) {
      setErrorMsg('Failed to export PDF: ' + (err.message || err))
      console.error(err)
    }
    setBusy(false)
  }

  return (
    <ToolLayout title="Reorder Pages" description="Drag thumbnails to reorder PDF pages, then export the result.">
      <div className="mx-auto max-w-4xl space-y-5">
        {errorMsg && (
          <div ref={errorRef} tabIndex={-1} aria-live="assertive" className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive outline-none">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {errorMsg}
          </div>
        )}
        {successMsg && (
          <div ref={successRef} tabIndex={-1} aria-live="polite" className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm font-semibold text-primary outline-none">
            <CheckCircle className="h-4 w-4 shrink-0" /> {successMsg}
          </div>
        )}
        {busy && (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-end gap-1" aria-hidden="true"><span className="dex-bounce-dot bg-current" /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.15s' }} /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.3s' }} /></span>
            Processing, please wait...
          </div>
        )}

        {!file && <FileDropZone onFiles={loadFiles} accept="application/pdf" disabled={busy} hint="Drag thumbnails to reorder pages, then export." />}

        {file && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-foreground">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
            <button type="button" onClick={reset} disabled={busy} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-50">
              <X className="h-4 w-4" /> Remove
            </button>
          </div>
        )}

        {pages.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {pages.map((p, i) => (
                <div key={i} draggable={!busy} onDragStart={e => !busy && onDragStart(e, i)} onDragOver={e => e.preventDefault()} onDrop={e => !busy && onDrop(e, i)} className={`rounded-xl border border-border bg-card p-2 text-center ${busy ? 'opacity-70' : 'cursor-grab active:cursor-grabbing'}`}>
                  <img src={p.thumb} className="h-28 w-full rounded-lg border border-border object-cover" alt={`Page ${p.idx + 1}`} />
                  <div className="mt-2 text-xs font-semibold text-muted-foreground">Pos {i + 1}</div>
                </div>
              ))}
            </div>

            <FilenameInput
              value={outputFileName}
              onChange={(e) => setOutputFileName(e.target.value)}
              disabled={busy}
              placeholder="output_reordered"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={exportPdf} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Download className="h-4 w-4" /> {busy ? 'Exporting...' : 'Export Reordered PDF'}
              </button>
              <button type="button" onClick={reset} disabled={busy || !file} className="ml-auto inline-flex items-center gap-2 rounded-xl border border-destructive/30 px-4 py-2.5 text-sm font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-50">
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>
          </>
        )}
      </div>
    </ToolLayout>
  )
}
