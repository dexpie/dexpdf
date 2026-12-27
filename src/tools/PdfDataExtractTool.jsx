import React, { useState } from 'react'
import { saveAs } from 'file-saver'
import { AlertTriangle, BookOpen, CheckCircle, Contrast, Download, FileCode2, FileJson, FileText, Table } from 'lucide-react'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { configurePdfWorker } from '../utils/pdfWorker'

configurePdfWorker()

const CONFIG = {
  pdf2json: { title: 'PDF to JSON', description: 'Export page text and positioned text items to structured JSON.', icon: FileJson, ext: 'json' },
  pdf2csv: { title: 'PDF to CSV', description: 'Export each positioned text item as a CSV row.', icon: Table, ext: 'csv' },
  pdf2rtf: { title: 'PDF to RTF', description: 'Export readable PDF text to a Rich Text Format document.', icon: FileCode2, ext: 'rtf' },
  pdf2markdown: { title: 'PDF to Markdown', description: 'Export readable PDF text with page headings.', icon: FileText, ext: 'md' },
  pdf2epub: { title: 'PDF to EPUB', description: 'Create a reflowable EPUB from readable PDF text.', icon: BookOpen, ext: 'epub' },
  'pdf-grayscale': { title: 'PDF Grayscale', description: 'Render every page in grayscale and create a new PDF.', icon: Contrast, ext: 'pdf' },
}

const escapeCsv = value => `"${String(value ?? '').replace(/"/g, '""')}"`
const escapeXml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char])
const baseName = name => name.replace(/\.pdf$/i, '')

// Rebuilds readable lines/paragraphs from positioned items instead of
// space-joining everything into one line.
function buildPageText(items) {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x)
  const lines = []
  for (const item of sorted) {
    const tolerance = Math.max(3, item.height * 0.45)
    const line = lines.find(candidate => Math.abs(candidate.y - item.y) <= tolerance)
    if (line) line.items.push(item)
    else lines.push({ y: item.y, height: item.height || 10, items: [item] })
  }
  lines.sort((a, b) => b.y - a.y)

  let text = ''
  let prevLine = null
  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x)
    let lineText = ''
    let lastRight = null
    for (const item of line.items) {
      if (lastRight !== null && item.x > lastRight + Math.max(2, item.height * 0.25)) lineText += ' '
      lineText += item.text
      lastRight = item.x + item.width
    }
    lineText = lineText.trim()
    if (!lineText) continue
    if (prevLine) {
      const gap = prevLine.y - line.y
      text += gap > Math.max(prevLine.height, line.height) * 1.8 ? '\n\n' : '\n'
    }
    text += lineText
    prevLine = line
  }
  return text.trim()
}

async function readPages(pdf) {
  const pages = []
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    const items = content.items.map(item => ({
      text: item.str,
      x: Math.round(item.transform?.[4] || 0),
      y: Math.round(item.transform?.[5] || 0),
      width: Math.round(item.width || 0),
      height: Math.round(item.height || 0),
    })).filter(item => item.text.trim())
    pages.push({ page: pageNumber, text: buildPageText(items), items })
  }
  return pages
}

// RTF-safe escaping: braces/backslash, newlines as \par, and non-ASCII as
// \uN? unicode escapes (output stays pure ASCII, readable in Word alike).
function escapeRtf(value) {
  let out = ''
  for (const ch of String(value ?? '')) {
    if (ch === '\\') out += '\\\\'
    else if (ch === '{') out += '\\{'
    else if (ch === '}') out += '\\}'
    else if (ch === '\n') out += '\\par\n'
    else if (ch === '\t') out += ' '
    else if (ch === '\r') continue
    else {
      const code = ch.codePointAt(0)
      if (code < 32) continue
      if (code <= 127) {
        out += ch
      } else if (code <= 0xFFFF) {
        out += `\\u${code > 32767 ? code - 65536 : code}?`
      } else {
        const units = String.fromCodePoint(code).split('')
        // split('') breaks surrogates intentionally here: two UTF-16 units
        for (const unit of units) {
          const u = unit.charCodeAt(0)
          out += `\\u${u > 32767 ? u - 65536 : u}?`
        }
      }
    }
  }
  return out
}

async function createEpub(file, pages) {
  const JSZip = (await import('jszip')).default
  const zip = new JSZip()
  const id = `dexpdf-${Date.now()}`
  const title = baseName(file.name)

  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' })
  zip.file('META-INF/container.xml', `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`)

  const manifest = []
  const spine = []
  pages.forEach(page => {
    const fileName = `page-${page.page}.xhtml`
    manifest.push(`<item id="page${page.page}" href="${fileName}" media-type="application/xhtml+xml"/>`)
    spine.push(`<itemref idref="page${page.page}"/>`)
    const bodyHtml = page.text
      .split(/\n\n+/)
      .filter(Boolean)
      .map(paragraph => `<p>${paragraph.split('\n').map(escapeXml).join('<br/>')}</p>`)
      .join('')
    zip.file(`OEBPS/${fileName}`, `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${escapeXml(title)} - Page ${page.page}</title></head><body><h1>Page ${page.page}</h1>${bodyHtml}</body></html>`)
  })

  zip.file('OEBPS/content.opf', `<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="book-id">${id}</dc:identifier><dc:title>${escapeXml(title)}</dc:title><dc:language>en</dc:language></metadata><manifest>${manifest.join('')}</manifest><spine>${spine.join('')}</spine></package>`)
  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip' })
}

async function createGrayscalePdf(pdf) {
  const { PDFDocument } = await import('pdf-lib')
  const output = await PDFDocument.create()

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale: 1.5 })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    const context = canvas.getContext('2d', { willReadFrequently: true })
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: context, viewport }).promise

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
    for (let index = 0; index < imageData.data.length; index += 4) {
      const gray = Math.round(imageData.data[index] * 0.299 + imageData.data[index + 1] * 0.587 + imageData.data[index + 2] * 0.114)
      imageData.data[index] = gray
      imageData.data[index + 1] = gray
      imageData.data[index + 2] = gray
    }
    context.putImageData(imageData, 0, 0)

    // JPEG keeps grayscale pages small; white background was filled above
    // so transparency cannot turn black.
    const jpegBytes = await fetch(canvas.toDataURL('image/jpeg', 0.92)).then(response => response.arrayBuffer())
    const embedded = await output.embedJpg(jpegBytes)
    const outputPage = output.addPage([viewport.width, viewport.height])
    outputPage.drawImage(embedded, { x: 0, y: 0, width: viewport.width, height: viewport.height })
  }

  return new Blob([await output.save({ useObjectStreams: true })], { type: 'application/pdf' })
}

export default function PdfDataExtractTool({ toolId = 'pdf2json' }) {
  const config = CONFIG[toolId] || CONFIG.pdf2json
  const Icon = config.icon
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [preview, setPreview] = useState('')

  const handleFiles = files => {
    setFile(files[0] || null)
    setError('')
    setSuccess('')
    setPreview('')
  }

  const processPdf = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    setSuccess('')

    try {
      const pdfjs = await import('pdfjs-dist')
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
      let blob
      let output = ''

      if (toolId === 'pdf-grayscale') {
        blob = await createGrayscalePdf(pdf)
      } else {
        const pages = await readPages(pdf)
        if (toolId === 'pdf2json') {
          output = JSON.stringify({ filename: file.name, pageCount: pdf.numPages, pages }, null, 2)
          blob = new Blob([output], { type: 'application/json' })
        } else if (toolId === 'pdf2csv') {
          output = ['page,item,text,x,y,width,height', ...pages.flatMap(page => page.items.map((item, index) => [page.page, index + 1, escapeCsv(item.text), item.x, item.y, item.width, item.height].join(',')))].join('\n')
          blob = new Blob([output], { type: 'text/csv;charset=utf-8' })
        } else if (toolId === 'pdf2rtf') {
          const text = pages.map(page => `Page ${page.page}\\par ${escapeRtf(page.text)}\\par\\par`).join('')
          output = `{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0 Arial;}}\\f0\\fs22 ${text}}`
          blob = new Blob([output], { type: 'application/rtf' })
        } else if (toolId === 'pdf2markdown') {
          output = pages.map(page => `## Page ${page.page}\n\n${page.text}`).join('\n\n')
          blob = new Blob([output], { type: 'text/markdown;charset=utf-8' })
        } else if (toolId === 'pdf2epub') {
          blob = await createEpub(file, pages)
        }
      }

      if (!blob) throw new Error('No output was generated.')
      saveAs(blob, `${baseName(file.name)}.${config.ext}`)
      setPreview(output.slice(0, 800))
      setSuccess(`${config.title} completed successfully.`)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Could not process this PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolLayout title={config.title} description={config.description}>
      <div className="mx-auto max-w-3xl space-y-5">
        {!file && <FileDropZone onFiles={handleFiles} accept="application/pdf" hint="Select one readable PDF file" />}
        {file && (
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
                <div className="min-w-0"><p className="truncate font-semibold text-foreground">{file.name}</p><p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p></div>
              </div>
              <button onClick={() => handleFiles([])} className="text-sm font-medium text-muted-foreground hover:text-foreground">Remove</button>
            </div>
            {preview && <pre className="mb-4 max-h-52 overflow-auto whitespace-pre-wrap rounded-xl bg-secondary p-4 text-xs text-muted-foreground">{preview}</pre>}
            {error && <div className="mb-4 flex gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="h-5 w-5 shrink-0" />{error}</div>}
            {success && <div className="mb-4 flex gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-600"><CheckCircle className="h-5 w-5 shrink-0" />{success}</div>}
            <button onClick={processPdf} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50">
              {busy ? <><span className="flex items-end gap-1" aria-hidden="true"><span className="dex-bounce-dot bg-current" /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.15s' }} /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.3s' }} /></span>Processing...</> : <><Download className="h-5 w-5" />Create {config.ext.toUpperCase()}</>}
            </button>
          </div>
        )}
      </div>
    </ToolLayout>
  )
}
