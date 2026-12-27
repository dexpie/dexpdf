import React, { useState, useRef, useEffect } from 'react'
import { AlertTriangle, CheckCircle, FileText, X } from 'lucide-react'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { configurePdfWorker } from '../utils/pdfWorker'

configurePdfWorker()

export default function PDFInfoTool() {
  const [file, setFile] = useState(null)
  const [info, setInfo] = useState(null)
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const errorRef = useRef(null)
  const successRef = useRef(null)
  useEffect(() => { if (errorMsg && errorRef.current) errorRef.current.focus() }, [errorMsg])
  useEffect(() => { if (successMsg && successRef.current) successRef.current.focus() }, [successMsg])

  const reset = () => { setFile(null); setInfo(null); setErrorMsg(''); setSuccessMsg('') }

  const handleFiles = async (files) => {
    setErrorMsg(''); setSuccessMsg(''); setInfo(null)
    const f = files?.[0]
    if (!f) return
    setFile(f)
    setBusy(true)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const arr = await f.arrayBuffer()
      const pdf = await PDFDocument.load(arr)

      const creationDate = pdf.getCreationDate()
      const modificationDate = pdf.getModificationDate()

      setInfo({
        pages: pdf.getPageCount(),
        title: pdf.getTitle() || 'No title',
        author: pdf.getAuthor() || 'Unknown author',
        subject: pdf.getSubject() || 'No subject',
        creator: pdf.getCreator() || 'Unknown creator',
        producer: pdf.getProducer() || 'Unknown producer',
        creationDate: creationDate ? creationDate.toISOString() : 'Unknown',
        modificationDate: modificationDate ? modificationDate.toISOString() : 'Unknown',
        fileSize: f.size,
        fileName: f.name
      })
      setSuccessMsg('PDF info loaded successfully.')
    } catch (err) {
      setErrorMsg('Failed to read PDF: ' + (err.message || err))
      setInfo({ error: 'Could not read PDF' })
      console.error('Error reading PDF', err)
    }
    setBusy(false)
  }

  const rows = info && !info.error ? [
    ['File Name', info.fileName],
    ['File Size', `${(info.fileSize / 1024).toFixed(2)} KB (${(info.fileSize / (1024 * 1024)).toFixed(2)} MB)`],
    ['Total Pages', String(info.pages)],
    ['Title', info.title],
    ['Author', info.author],
    ['Subject', info.subject],
    ['Creator', info.creator],
    ['Producer', info.producer],
    ['Created', info.creationDate === 'Unknown' ? 'Unknown' : new Date(info.creationDate).toLocaleString('id-ID')],
    ['Modified', info.modificationDate === 'Unknown' ? 'Unknown' : new Date(info.modificationDate).toLocaleString('id-ID')],
  ] : []

  return (
    <ToolLayout title="PDF Info" description="Upload a PDF to view basic information (page count, metadata).">
      <div className="mx-auto max-w-3xl space-y-5">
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

        {!file && <FileDropZone onFiles={handleFiles} accept="application/pdf" disabled={busy} hint="Select one PDF file" />}

        {busy && (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-end gap-1" aria-hidden="true"><span className="dex-bounce-dot bg-current" /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.15s' }} /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.3s' }} /></span>
            Processing, please wait...
          </div>
        )}

        {file && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="h-5 w-5" /></div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-foreground">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
            <button type="button" onClick={reset} disabled={busy} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-50">
              <X className="h-4 w-4" /> Remove
            </button>
          </div>
        )}

        {info && (
          <div className="rounded-2xl border border-border bg-card p-6">
            {info.error ? (
              <p className="font-semibold text-destructive">{info.error}</p>
            ) : (
              <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-3 text-sm">
                {rows.map(([label, value], i) => (
                  <React.Fragment key={label}>
                    <dt className={`font-semibold text-muted-foreground ${i >= 3 ? 'border-t border-border pt-3' : ''}`}>{label}:</dt>
                    <dd className={`break-words text-foreground ${value === String(info.pages) ? 'font-semibold' : ''} ${i >= 3 ? 'border-t border-border pt-3' : ''}`}>{value}</dd>
                  </React.Fragment>
                ))}
              </dl>
            )}
          </div>
        )}
      </div>
    </ToolLayout>
  )
}
