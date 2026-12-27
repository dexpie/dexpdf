import React, { useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from 'docx'
import FilenameInput from '../components/FilenameInput'
import { getOutputFilename, getDefaultFilename } from '../utils/fileHelpers'
import { triggerConfetti } from '../utils/confetti'
import UniversalBatchProcessor from '../components/UniversalBatchProcessor'
import { configurePdfWorker } from '../utils/pdfWorker'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import {
  AlertCircle,
  CheckCircle,
  Cloud,
  ExternalLink,
  FileOutput,
  FileText,
  Images,
  KeyRound,
  Laptop,
  ScanText,
  Settings,
  ShieldCheck
} from 'lucide-react'
import { motion } from 'framer-motion'
import ResultPage from '../components/common/ResultPage'
import { LIST_ITEM_RE, joinWrappedLines } from '../utils/textLayout'

configurePdfWorker()

async function cloudPdfToWord(file, {
  apiKey = '',
  ocrMode = 'auto',
  onProgress
} = {}) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('format', 'docx')
  formData.append('layout', 'exact')
  formData.append('ocrMode', ocrMode)
  formData.append('ocrLanguage', 'auto')
  if (apiKey.trim()) formData.append('apiKey', apiKey.trim())

  onProgress?.(12, 'Uploading securely for exact-layout conversion...')
  const response = await fetch('/api/convert', {
    method: 'POST',
    body: formData
  })

  onProgress?.(78, 'Receiving the converted Word document...')

  if (!response.ok) {
    const errorText = await response.text()
    let details = { error: errorText }
    try {
      details = JSON.parse(errorText)
    } catch {}

    const error = new Error(details.error || 'Cloud conversion failed.')
    error.status = response.status
    error.code = details.code
    throw error
  }

  const blob = await response.blob()
  const signature = new Uint8Array(await blob.slice(0, 4).arrayBuffer())
  const isZipFile = signature[0] === 0x50 && signature[1] === 0x4b

  if (!isZipFile || blob.size < 100) {
    throw new Error('The cloud provider returned an invalid Word document.')
  }

  onProgress?.(100, 'Exact-layout Word document is ready.')
  return blob
}

/**
 * Advanced PDF to Word conversion with multiple engine options
 */
async function advancedPdfToWord(file, onProgress) {
  const data = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data }).promise.catch(e => {
    if (e.name === 'PasswordException') throw new Error('PDF is password protected. Unlock it first.')
    throw new Error('Corrupted or invalid PDF file.')
  })

  const paragraphs = []
  const numPages = pdf.numPages

  // Process pages concurrently in batches
  const BATCH_SIZE = 10
  for (let start = 1; start <= numPages; start += BATCH_SIZE) {
    const end = Math.min(start + BATCH_SIZE - 1, numPages)
    const pagePromises = []

    for (let i = start; i <= end; i++) {
      pagePromises.push(
        pdf.getPage(i).then(async page => {
          const txtContent = await page.getTextContent()
          const viewport = page.getViewport({ scale: 1 })
          return { pageNum: i, txtContent, pageWidth: viewport.width }
        }).catch(e => {
          console.warn(`Skipping page ${i}`, e)
          return { pageNum: i, txtContent: { items: [] }, pageWidth: 0 }
        })
      )
    }

    const pagesData = await Promise.all(pagePromises)
    pagesData.sort((a, b) => a.pageNum - b.pageNum)

    for (const { pageNum, txtContent, pageWidth } of pagesData) {
      const lineMap = new Map()
      let allFontHeights = []

      txtContent.items.forEach(item => {
        if (!item.str || !item.str.trim()) return
        const fontHeight = Math.abs(item.transform[3]) || item.height || 12
        allFontHeights.push(fontHeight)

        const tolerance = Math.max(2, fontHeight * 0.2)
        const y = Math.round(item.transform[5] / tolerance) * tolerance

        if (!lineMap.has(y)) lineMap.set(y, [])
        lineMap.get(y).push({
          text: item.str,
          x: item.transform[4],
          width: item.width || 0,
          fontHeight,
          fontName: item.fontName || ''
        })
      })

      const avgFontHeight = allFontHeights.length > 0
        ? allFontHeights.reduce((a, b) => a + b, 0) / allFontHeights.length
        : 12

      const sortedYPositions = Array.from(lineMap.keys()).sort((a, b) => b - a)
      let maxLineRight = 0
      lineMap.forEach(items => {
        items.forEach(item => {
          maxLineRight = Math.max(maxLineRight, item.x + item.width)
        })
      })
      const shortLineThreshold = Math.max(maxLineRight * 0.55, pageWidth * 0.4)

      let currentLineItems = []
      let prevY = null
      let prevFontHeight = 12
      let prevLineFirstX = null
      let prevLineRight = null

      const flushParagraph = () => {
        if (currentLineItems.length > 0) {
          paragraphs.push(formatParagraph(currentLineItems, avgFontHeight))
          currentLineItems = []
        }
      }

      for (const y of sortedYPositions) {
        const items = lineMap.get(y).sort((a, b) => a.x - b.x)
        const lineFontHeight = items[0]?.fontHeight || 12
        const firstX = items[0]?.x ?? 0

        if (prevY !== null) {
          const gap = prevY - y
          const bigGap = gap > prevFontHeight * 1.3
          const indented = prevLineFirstX !== null && firstX > prevLineFirstX + lineFontHeight * 1.5
          const prevLineEndedShort = prevLineRight !== null && prevLineRight < shortLineThreshold
          const startsWithBullet = LIST_ITEM_RE.test((items[0]?.text || '').trim())
          if (bigGap || indented || prevLineEndedShort || startsWithBullet) {
            flushParagraph()
          }
        }

        let lineText = ''
        let lastX = null
        for (const item of items) {
          if (lastX !== null && item.x > lastX + (item.fontHeight * 0.25)) {
            lineText += ' '
          }
          lineText += item.text
          lastX = item.x + item.width
        }

        if (lineText.trim()) {
          currentLineItems.push({
            text: lineText.trim(),
            fontHeight: lineFontHeight,
            fontName: items[0]?.fontName || ''
          })
          prevFontHeight = lineFontHeight
          prevLineFirstX = firstX
          const lastItem = items[items.length - 1]
          prevLineRight = lastItem.x + (lastItem.width || 0)
        }
        prevY = y
      }

      flushParagraph()

      if (pageNum < numPages && paragraphs.length > 0) {
        paragraphs.push(new Paragraph({ text: '', pageBreakBefore: true }))
      }

      if (onProgress) {
        onProgress(Math.min(90, (end / numPages) * 100))
      }
    }
  }

  if (paragraphs.length === 0) {
    throw new Error('No text could be extracted. The PDF might be scanned/image-only.')
  }

  if (onProgress) onProgress(95)

  const doc = new Document({ sections: [{ children: paragraphs }] })
  const blob = await Packer.toBlob(doc)
  if (onProgress) onProgress(100)

  return blob
}

function formatParagraph(lineItems, avgFontHeight) {
  const combinedText = joinWrappedLines(lineItems)
  const maxFontInPara = Math.max(...lineItems.map(l => l.fontHeight))
  const isBold = lineItems.some(l =>
    l.fontName.toLowerCase().includes('bold') ||
    l.fontName.toLowerCase().includes('heavy')
  )

  const docxFontSize = Math.max(16, Math.round(maxFontInPara * 2))

  if (maxFontInPara > avgFontHeight * 1.4) {
    return new Paragraph({
      children: [new TextRun({ text: combinedText, bold: true, size: docxFontSize })],
      heading: HeadingLevel.HEADING_1
    })
  } else if (maxFontInPara > avgFontHeight * 1.2) {
    return new Paragraph({
      children: [new TextRun({ text: combinedText, bold: true, size: docxFontSize })],
      heading: HeadingLevel.HEADING_2
    })
  } else if (isBold) {
    return new Paragraph({
      children: [new TextRun({ text: combinedText, bold: true, size: docxFontSize })],
      spacing: { after: 120, line: 276 }
    })
  } else {
    return new Paragraph({
      children: [new TextRun({ text: combinedText, size: docxFontSize })],
      spacing: { after: 120, line: 276 }
    })
  }
}

// Reading-order text from PaddleOCR line items: group by vertical center
// into lines, sort each line left-to-right.
function paddleItemsToText(items) {
  const annotated = (items || [])
    .filter(it => (it.text || '').trim() && Array.isArray(it.poly) && it.poly.length)
    .map(item => {
      const xs = item.poly.map(p => p.x)
      const ys = item.poly.map(p => p.y)
      const y0 = Math.min(...ys)
      const y1 = Math.max(...ys)
      return { text: item.text.trim(), x0: Math.min(...xs), cy: (y0 + y1) / 2, h: Math.max(1, y1 - y0) }
    })
  annotated.sort((a, b) => a.cy - b.cy || a.x0 - b.x0)
  const lines = []
  for (const a of annotated) {
    const line = lines.find(l => Math.abs(a.cy - l.cy) <= Math.max(12, a.h * 0.6))
    if (line) {
      line.items.push(a)
      line.cy = line.items.reduce((sum, it) => sum + it.cy, 0) / line.items.length
    } else {
      lines.push({ cy: a.cy, items: [a] })
    }
  }
  lines.sort((a, b) => a.cy - b.cy)
  return lines
    .map(line => line.items.sort((a, b) => a.x0 - b.x0).map(a => a.text).join(' '))
    .join('\n')
}

function paragraphsFromOcrText(text, pageNumber, totalPages) {
  const blocks = text
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map(block => block.split('\n').map(line => line.trim()).filter(Boolean).join(' '))
    .filter(Boolean)

  const paragraphs = blocks.map(block => new Paragraph({
    children: [new TextRun({ text: block, size: 22 })],
    spacing: { after: 160, line: 276 }
  }))

  if (pageNumber < totalPages && paragraphs.length > 0) {
    paragraphs.push(new Paragraph({ text: '', pageBreakBefore: true }))
  }

  return paragraphs
}

function paragraphsFromNativeText(textContent, pageNumber, totalPages) {
  const lineMap = new Map()
  const fontHeights = []

  textContent.items.forEach(item => {
    if (!item.str?.trim()) return
    const fontHeight = Math.abs(item.transform?.[3]) || item.height || 12
    const y = Math.round((item.transform?.[5] || 0) / 3) * 3
    fontHeights.push(fontHeight)
    if (!lineMap.has(y)) lineMap.set(y, [])
    lineMap.get(y).push({
      text: item.str.trim(),
      x: item.transform?.[4] || 0,
      width: item.width || 0,
      fontHeight,
      fontName: item.fontName || ''
    })
  })

  const avgFontHeight = fontHeights.length
    ? fontHeights.reduce((sum, value) => sum + value, 0) / fontHeights.length
    : 12

  const sortedEntries = Array.from(lineMap.entries())
    .sort(([firstY], [secondY]) => secondY - firstY)

  let maxLineRight = 0
  sortedEntries.forEach(([, items]) => {
    items.forEach(item => {
      maxLineRight = Math.max(maxLineRight, item.x + item.width)
    })
  })
  const shortLineThreshold = maxLineRight * 0.55

  const paragraphs = []
  let currentLineItems = []
  let prevY = null
  let prevFontHeight = 12
  let prevLineFirstX = null
  let prevLineRight = null

  const flushParagraph = () => {
    if (currentLineItems.length > 0) {
      paragraphs.push(formatParagraph(currentLineItems, avgFontHeight))
      currentLineItems = []
    }
  }

  for (const [y, items] of sortedEntries) {
    const sortedItems = items.sort((first, second) => first.x - second.x)
    const lineFontHeight = Math.max(...sortedItems.map(item => item.fontHeight))
    const firstX = sortedItems[0]?.x ?? 0
    const lineText = sortedItems.map(item => item.text).join(' ').replace(/\s+/g, ' ').trim()
    if (!lineText) continue

    if (prevY !== null) {
      const gap = prevY - y
      const bigGap = gap > prevFontHeight * 1.3
      const indented = prevLineFirstX !== null && firstX > prevLineFirstX + lineFontHeight * 1.5
      const prevLineEndedShort = prevLineRight !== null && prevLineRight < shortLineThreshold
      const startsWithBullet = LIST_ITEM_RE.test(lineText)
      if (bigGap || indented || prevLineEndedShort || startsWithBullet) {
        flushParagraph()
      }
    }

    currentLineItems.push({
      text: lineText,
      fontHeight: lineFontHeight,
      fontName: sortedItems.map(item => item.fontName).join(' ')
    })
    prevY = y
    prevFontHeight = lineFontHeight
    prevLineFirstX = firstX
    const lastItem = sortedItems[sortedItems.length - 1]
    prevLineRight = lastItem.x + (lastItem.width || 0)
  }

  flushParagraph()

  if (pageNumber < totalPages && paragraphs.length > 0) {
    paragraphs.push(new Paragraph({ text: '', pageBreakBefore: true }))
  }

  return paragraphs
}

async function optimizedOcrPdfToWord(file, { language = 'ind', onProgress } = {}) {
  const data = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data }).promise.catch(error => {
    if (error.name === 'PasswordException') throw new Error('PDF is password protected. Unlock it first.')
    throw new Error('Corrupted or invalid PDF file.')
  })

  let scheduler = null
  const workers = []
  let recognizedCharacterCount = 0

  try {
    const pageResults = new Array(pdf.numPages)
    const ocrPageIndexes = []
    onProgress?.(8, 'Checking which pages need OCR...')

    for (let pageIndex = 0; pageIndex < pdf.numPages; pageIndex++) {
      const page = await pdf.getPage(pageIndex + 1)
      const textContent = await page.getTextContent()
      const nativeCharacterCount = textContent.items
        .map(item => item.str || '')
        .join('')
        .replace(/\s/g, '')
        .length

      if (nativeCharacterCount >= 24) {
        pageResults[pageIndex] = paragraphsFromNativeText(textContent, pageIndex + 1, pdf.numPages)
        recognizedCharacterCount += nativeCharacterCount
      } else {
        ocrPageIndexes.push(pageIndex)
      }
      page.cleanup()
    }

    if (ocrPageIndexes.length > 0) {
      // Prefer PaddleOCR PP-OCRv6 (much more accurate than Tesseract on
      // scans/photos); fall back to the Tesseract scheduler below only if
      // the Paddle model/engine cannot load in this browser.
      let paddleOcr = null
      try {
        const { PaddleOCR } = await import(/* webpackIgnore: true */ 'https://cdn.jsdelivr.net/npm/@paddleocr/paddleocr-js@0.4.2/+esm')
        paddleOcr = await PaddleOCR.create({
          lang: language === 'ind' ? 'id' : 'en',
          ocrVersion: 'PP-OCRv6',
          textDetectionModelName: 'PP-OCRv6_small_det',
          textRecognitionModelName: 'PP-OCRv6_small_rec',
          textDetLimitSideLen: 2400,
          ortOptions: {
            backend: 'wasm',
            wasmPaths: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.26.0/dist/',
          },
        })
      } catch (paddleError) {
        console.warn('PaddleOCR unavailable for PdfToWord OCR, falling back to Tesseract:', paddleError)
        paddleOcr = null
      }

      if (paddleOcr) {
        try {
          for (let done = 0; done < ocrPageIndexes.length; done++) {
            const pageIndex = ocrPageIndexes[done]
            const pageNumber = pageIndex + 1
            onProgress?.(
              22 + Math.round((done / ocrPageIndexes.length) * 66),
              `OCR page ${pageNumber} (${done + 1} of ${ocrPageIndexes.length} scanned pages, PaddleOCR)...`
            )
            const page = await pdf.getPage(pageNumber)
            const baseViewport = page.getViewport({ scale: 1 })
            const longestSide = Math.max(baseViewport.width, baseViewport.height)
            const scale = Math.max(1, 2400 / longestSide)
            const viewport = page.getViewport({ scale })
            const canvas = document.createElement('canvas')
            canvas.width = Math.ceil(viewport.width)
            canvas.height = Math.ceil(viewport.height)
            const context = canvas.getContext('2d')
            context.fillStyle = '#ffffff'
            context.fillRect(0, 0, canvas.width, canvas.height)
            await page.render({ canvasContext: context, viewport }).promise

            const [ocrResult] = await paddleOcr.predict(canvas)
            const recognizedText = paddleItemsToText(ocrResult?.items || [])
            recognizedCharacterCount += recognizedText.replace(/\s/g, '').length
            pageResults[pageIndex] = paragraphsFromOcrText(recognizedText, pageNumber, pdf.numPages)

            canvas.width = 1
            canvas.height = 1
            page.cleanup()
          }
        } finally {
          await paddleOcr.dispose?.().catch(() => {})
        }
      } else {
      const { createWorker, createScheduler } = await import('tesseract.js')
      scheduler = createScheduler()
      const workerCount = ocrPageIndexes.length >= 4 && (navigator.hardwareConcurrency || 2) >= 6 ? 2 : 1
      let completedOcrPages = 0
      let nextOcrIndex = 0

      onProgress?.(
        15,
        `${ocrPageIndexes.length} of ${pdf.numPages} pages need OCR. Loading language model...`
      )

      for (let index = 0; index < workerCount; index++) {
        const worker = await createWorker(language, 1, {
          logger: message => {
            if (message.status === 'loading tesseract core') {
              onProgress?.(18, 'Starting the OCR engine...')
            }
          }
        })
        await worker.setParameters({
          preserve_interword_spaces: '1',
          tessedit_pageseg_mode: '3'
        })
        scheduler.addWorker(worker)
        workers.push(worker)
      }

      async function processNextOcrPage() {
        while (nextOcrIndex < ocrPageIndexes.length) {
          const pageIndex = ocrPageIndexes[nextOcrIndex++]
          const pageNumber = pageIndex + 1
          onProgress?.(
            22 + Math.round((completedOcrPages / ocrPageIndexes.length) * 66),
            `OCR page ${pageNumber} (${completedOcrPages + 1} of ${ocrPageIndexes.length} scanned pages)...`
          )

          const page = await pdf.getPage(pageNumber)
          const baseViewport = page.getViewport({ scale: 1 })
          const longestSide = Math.max(baseViewport.width, baseViewport.height)
          const scale = Math.min(3, Math.max(1.55, 2400 / longestSide))
          const viewport = page.getViewport({ scale })
          const canvas = document.createElement('canvas')
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          const context = canvas.getContext('2d', { willReadFrequently: true })
          context.fillStyle = '#ffffff'
          context.fillRect(0, 0, canvas.width, canvas.height)
          await page.render({ canvasContext: context, viewport }).promise

          const result = await scheduler.addJob('recognize', canvas)
          const recognizedText = result?.data?.text?.trim() || ''
          recognizedCharacterCount += recognizedText.replace(/\s/g, '').length
          pageResults[pageIndex] = paragraphsFromOcrText(recognizedText, pageNumber, pdf.numPages)

          canvas.width = 1
          canvas.height = 1
          page.cleanup()
          completedOcrPages += 1
        }
      }

      await Promise.all(Array.from({ length: workerCount }, () => processNextOcrPage()))
      }
    } else {
      onProgress?.(80, 'All pages already contain selectable text.')
    }

    const paragraphs = pageResults.flat().filter(Boolean)

    if (recognizedCharacterCount === 0 || paragraphs.length === 0) {
      throw new Error('No readable text was found in the scanned pages.')
    }

    onProgress?.(92, 'Building editable Word document...')
    const doc = new Document({
      sections: [{
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 }
          }
        },
        children: paragraphs
      }]
    })
    const blob = await Packer.toBlob(doc)
    onProgress?.(100, 'Word document is ready.')
    return blob
  } finally {
    if (scheduler) {
      await scheduler.terminate().catch(() => {
        workers.forEach(worker => worker.terminate().catch(() => {}))
      })
    }
    pdf.destroy()
  }
}

/**
 * PdfToWordTool - Convert PDF to editable Word documents
 * Supports local extraction plus cloud exact-layout conversion for visual PDFs.
 */
export default function PdfToWordTool() {
  const [batchMode, setBatchMode] = useState(false)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressText, setProgressText] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [downloadUrl, setDownloadUrl] = useState(null)
  const [outputFileName, setOutputFileName] = useState('')
  const [conversionMode, setConversionMode] = useState('layout')
  const [thumbnail, setThumbnail] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [documentKind, setDocumentKind] = useState('unknown')
  const [hasVisualAssets, setHasVisualAssets] = useState(false)
  const [ocrLanguage, setOcrLanguage] = useState('ind')
  const [cloudApiKey, setCloudApiKey] = useState('')
  const [showCloudKey, setShowCloudKey] = useState(false)

  async function handleFileChange(files) {
    setErrorMsg('')
    setSuccessMsg('')
    const f = files[0]
    if (!f) return

    if (!f.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Please select a PDF file.')
      return
    }
    if (f.size > 50 * 1024 * 1024) {
      setErrorMsg('File is too large (max 50MB).')
      return
    }

    setFile(f)
    setOutputFileName(getDefaultFilename(f))
    setDocumentKind('analyzing')
    setHasVisualAssets(false)

    try {
      const data = await f.arrayBuffer()
      const pdf = await pdfjsLib.getDocument({ data }).promise
      setPageCount(pdf.numPages)

      const page = await pdf.getPage(1)
      const viewport = page.getViewport({ scale: 0.5 })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      const ctx = canvas.getContext('2d')
      await page.render({ canvasContext: ctx, viewport }).promise
      setThumbnail(canvas.toDataURL('image/jpeg', 0.7))

      const sampleSize = Math.min(pdf.numPages, 3)
      let pagesWithText = 0
      let pagesWithVisualAssets = 0
      const imageOperations = new Set([
        pdfjsLib.OPS.paintImageXObject,
        pdfjsLib.OPS.paintInlineImageXObject,
        pdfjsLib.OPS.paintImageMaskXObject,
        pdfjsLib.OPS.paintSolidColorImageMask
      ])

      for (let pageNumber = 1; pageNumber <= sampleSize; pageNumber++) {
        const samplePage = pageNumber === 1 ? page : await pdf.getPage(pageNumber)
        const textContent = await samplePage.getTextContent()
        const characters = textContent.items
          .map(item => item.str || '')
          .join('')
          .replace(/\s/g, '')
          .length
        if (characters >= 24) pagesWithText += 1

        const operatorList = await samplePage.getOperatorList()
        if (operatorList.fnArray.some(operation => imageOperations.has(operation))) {
          pagesWithVisualAssets += 1
        }
      }

      const detectedKind = pagesWithText === 0
        ? 'scanned'
        : pagesWithText < sampleSize
          ? 'mixed'
          : 'text'
      const visualAssetsDetected = pagesWithVisualAssets > 0

      setDocumentKind(detectedKind)
      setHasVisualAssets(visualAssetsDetected)
      // Privacy: never auto-select cloud mode. The user picks an engine explicitly;
      // detection results are shown as informational badges only.
      await pdf.destroy()
    } catch (e) {
      console.warn('Could not generate thumbnail', e)
      setDocumentKind('unknown')
    }
  }

  function formatBytes(n) {
    if (n == null) return '-'
    if (n < 1024) return n + ' B'
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
    return (n / (1024 * 1024)).toFixed(2) + ' MB'
  }

  async function convert() {
    if (!file) {
      setErrorMsg('Please select a PDF file first.')
      return
    }
    setErrorMsg('')
    setSuccessMsg('')
    setBusy(true)
    setProgress(0)
    setProgressText('')

    if (conversionMode === 'certificate') {
      try {
        const blob = await cloudPdfToWord(file, {
          apiKey: cloudApiKey,
          ocrMode: documentKind === 'scanned' ? 'force' : 'auto',
          onProgress: (percent, status) => {
            setProgress(Math.round(percent))
            setProgressText(status)
          }
        })
        setDownloadUrl(URL.createObjectURL(blob))
        triggerConfetti()
        setSuccessMsg('Certificate layout, visual assets, and recognized text were converted to Word.')
      } catch (error) {
        console.error(error)
        if (error.status === 401) {
          setShowCloudKey(true)
          setErrorMsg(
            'Cloud OCR is not authorized. Enter a valid ConvertAPI token below or update the server CONVERT_API_SECRET.'
          )
        } else if (error.status === 429) {
          setErrorMsg('Cloud OCR quota is exhausted. Use another token or try Smart OCR Local.')
        } else {
          setErrorMsg(`Cloud conversion failed: ${error.message}`)
        }
      } finally {
        setBusy(false)
        setProgressText('')
      }
      return
    }

    if (conversionMode === 'layout') {
      try {
        const blob = await optimizedOcrPdfToWord(file, {
          language: ocrLanguage,
          onProgress: (percent, status) => {
            setProgress(Math.round(percent))
            setProgressText(status)
          }
        })
        setDownloadUrl(URL.createObjectURL(blob))
        triggerConfetti()
        setSuccessMsg(
          documentKind === 'scanned' || documentKind === 'mixed'
            ? 'Scanned pages recognized and converted to editable Word.'
            : 'PDF converted locally to editable Word.'
        )
      } catch (error) {
        console.error(error)
        setErrorMsg(`Conversion failed: ${error.message}`)
      } finally {
        setBusy(false)
        setProgressText('')
      }
      return
    }

    if (documentKind === 'scanned' || documentKind === 'mixed') {
      setBusy(false)
      setErrorMsg('This PDF contains scanned pages. Select Smart OCR so image text can become editable.')
      return
    }

    try {
      setProgressText('Extracting the existing PDF text layer...')
      setProgress(10)
      const blob = await advancedPdfToWord(file, (percent) => {
        setProgress(Math.round(percent))
      })

      setProgress(95)
      const url = URL.createObjectURL(blob)

      setProgress(100)
      setDownloadUrl(url)

      triggerConfetti()
      setSuccessMsg('PDF converted successfully!')
    } catch (err) {
      console.error(err)
      const msg = err.message || 'Unknown error'
      if (msg.includes('password')) {
        setErrorMsg(msg)
      } else {
        setErrorMsg('Conversion failed: ' + msg)
      }
    } finally {
      setBusy(false)
      setProgressText('')
    }
  }

  const processBatchFile = async (file, index, onProgress) => {
    return optimizedOcrPdfToWord(file, {
      language: ocrLanguage,
      onProgress: percent => onProgress?.(percent)
    })
  }

  const resetFile = () => {
    setFile(null)
    setThumbnail(null)
    setPageCount(0)
    setOutputFileName('')
    setSuccessMsg('')
    setDownloadUrl(null)
    setErrorMsg('')
    setDocumentKind('unknown')
    setHasVisualAssets(false)
    setProgress(0)
    setProgressText('')
  }

  // Conversion mode options
  const modes = [
    {
      id: 'certificate',
      icon: Cloud,
      title: 'Certificate Layout (Cloud)',
      description: 'Keeps backgrounds, logos, stamps, signatures, and positioned text with exact-layout OCR.',
      badges: [
        { label: 'Best for certificates', class: 'bg-primary/10 text-primary' },
        { label: 'Uploads file', class: 'bg-amber-100 text-amber-700' }
      ]
    },
    {
      id: 'layout',
      icon: ScanText,
      title: 'Smart OCR Local',
      description: 'Extracts normal text instantly and OCRs only image-only pages with optimized local workers.',
      badges: [
        { label: 'Private', class: 'bg-primary/10 text-primary' },
        { label: 'Mixed PDF ready', class: 'bg-primary/10 text-primary' }
      ]
    },
    {
      id: 'text',
      icon: Laptop,
      title: 'Text Only',
      description: 'For PDFs with selectable text. Runs entirely in your browser without OCR.',
      badges: [
        { label: 'No upload', class: 'bg-secondary text-muted-foreground' },
        { label: 'Text PDFs only', class: 'bg-secondary text-muted-foreground' }
      ]
    }
  ]

  return (
    <ToolLayout
      title="PDF to Word"
      description="Convert normal, scanned, and visual PDFs into editable Microsoft Word files without losing the right workflow for each document"
      features={conversionMode === 'certificate'
        ? [
            {
              icon: Images,
              label: 'Visual layout preserved',
              desc: 'Exact layout keeps certificate artwork, images, and positioned text together'
            },
            {
              icon: Cloud,
              label: 'Cloud conversion',
              desc: 'The PDF is uploaded and its encrypted result may be stored temporarily for up to 3 hours'
            },
            {
              icon: ShieldCheck,
              label: 'Explicit privacy choice',
              desc: 'Use local Smart OCR instead when the document should not leave your device'
            }
          ]
        : undefined}
    >
      {/* Mode Toggle */}
      <div className="flex justify-center gap-2 mb-8">
        <button
          onClick={() => setBatchMode(false)}
          className={`px-5 py-2.5 rounded-xl font-medium transition-all ${
            !batchMode
              ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
              : 'bg-secondary text-muted-foreground hover:bg-muted'
          }`}
        >
          Single File
        </button>
        <button
          onClick={() => setBatchMode(true)}
          className={`px-5 py-2.5 rounded-xl font-medium transition-all ${
            batchMode
              ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/25'
              : 'bg-secondary text-muted-foreground hover:bg-muted'
          }`}
        >
          Batch Convert
        </button>
      </div>

      {batchMode ? (
        <UniversalBatchProcessor
          toolName="PDF to Word"
          processFile={processBatchFile}
          acceptedTypes=".pdf"
          outputExtension=".docx"
          maxFiles={100}
        />
      ) : (
        <div className="flex flex-col gap-6">

          {/* Error Alert */}
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-destructive"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <span className="font-semibold">{errorMsg}</span>
              </div>
              {conversionMode === 'certificate' && (
                <button
                  type="button"
                  onClick={() => {
                    setConversionMode('layout')
                    setErrorMsg('')
                  }}
                  className="mt-3 rounded-lg bg-card px-3 py-2 text-xs font-bold text-foreground shadow-sm transition hover:bg-secondary"
                >
                  Switch to Smart OCR Local
                </button>
              )}
            </motion.div>
          )}

          {/* Success State */}
          {successMsg && downloadUrl && (
            <ResultPage
              title="PDF Converted Successfully!"
              description="Your Word document is ready to download."
              downloadUrl={downloadUrl}
              downloadFilename={getOutputFilename(outputFileName, 'docx')}
              sourceFile={{
                name: file?.name || 'document.docx',
                size: file?.size || 0,
                type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
              }}
              toolId="pdf2word"
              onReset={resetFile}
            />
          )}

          {/* Upload Zone */}
          {!file && (
            <FileDropZone
              onFiles={handleFileChange}
              accept="application/pdf"
              disabled={busy}
              hint="Upload PDF to convert to Word (DOCX)"
            />
          )}

          {/* File Editor */}
          {file && !successMsg && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-6"
            >
              {/* File Info */}
              <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
                <div className="flex items-start gap-4 mb-6">
                  {/* Thumbnail */}
                  <div className="w-20 h-28 bg-secondary rounded-xl border border-border flex items-center justify-center overflow-hidden shrink-0">
                    {thumbnail ? (
                      <img src={thumbnail} alt="PDF Preview" className="w-full h-full object-cover" />
                    ) : (
                      <FileText className="w-8 h-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground truncate">{file.name}</h3>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                      <span>{formatBytes(file.size)}</span>
                      <span>•</span>
                      <span>{pageCount} {pageCount === 1 ? 'page' : 'pages'}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {documentKind === 'analyzing' && (
                        <span className="inline-flex rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                          Checking text layer...
                        </span>
                      )}
                      {documentKind === 'scanned' && (
                        <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                          Scanned PDF detected: OCR enabled
                        </span>
                      )}
                      {documentKind === 'mixed' && (
                        <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                          Mixed PDF detected: OCR enabled where needed
                        </span>
                      )}
                      {documentKind === 'text' && (
                        <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          Selectable text detected
                        </span>
                      )}
                      {hasVisualAssets && (
                        <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                          Visual assets detected
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={resetFile}
                    className="text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Change
                  </button>
                </div>

                {/* Progress Bar */}
                {busy && (
                  <div className="mb-5 space-y-2">
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{progressText || 'Preparing conversion...'}</span>
                      <span>{progress}%</span>
                    </div>
                  </div>
                )}

                {/* Conversion Mode Selection */}
                <div className="bg-secondary/50 rounded-xl p-5 border border-border">
                  <div className="flex items-center gap-2 mb-4 text-foreground font-semibold">
                    <Settings className="w-5 h-5" />
                    Conversion Engine
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {modes.map((mode) => (
                      <div
                        key={mode.id}
                        onClick={() => {
                          if (busy) return
                          setConversionMode(mode.id)
                          setErrorMsg('')
                        }}
                        className={`
                          cursor-pointer p-4 rounded-xl border-2 transition-all relative
                          ${conversionMode === mode.id
                            ? 'border-primary bg-card shadow-md'
                            : 'border-border bg-card/50 opacity-70 hover:opacity-100 hover:border-primary/30'
                          }
                          ${busy ? 'opacity-50 cursor-not-allowed' : ''}
                        `}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <mode.icon className={`w-5 h-5 ${conversionMode === mode.id ? 'text-primary' : 'text-muted-foreground'}`} />
                          <span className="font-semibold text-foreground">{mode.title}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{mode.description}</p>
                        <div className="flex gap-2 flex-wrap">
                          {mode.badges.map((badge, i) => (
                            <span key={i} className={`text-xs font-medium px-2 py-0.5 rounded-full ${badge.class}`}>
                              {badge.label}
                            </span>
                          ))}
                        </div>
                        {conversionMode === mode.id && (
                          <div className="absolute top-3 right-3 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                            <CheckCircle className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {conversionMode === 'layout' && (documentKind === 'scanned' || documentKind === 'mixed') && (
                    <div className="mt-4 border-t border-border pt-4">
                      <label htmlFor="pdf-word-ocr-language" className="mb-2 block text-sm font-medium text-foreground">
                        Scanned document language
                      </label>
                      <select
                        id="pdf-word-ocr-language"
                        value={ocrLanguage}
                        onChange={event => setOcrLanguage(event.target.value)}
                        disabled={busy}
                        className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="ind">Bahasa Indonesia</option>
                        <option value="eng">English</option>
                      </select>
                    </div>
                  )}

                  {conversionMode === 'layout' && (
                    <p className="mt-4 border-t border-border pt-4 text-xs text-muted-foreground">
                      Runs locally in your browser. Pages with selectable text skip OCR automatically.
                    </p>
                  )}

                  {conversionMode === 'certificate' && (
                    <div className="mt-4 space-y-4 border-t border-border pt-4">
                      <div className="rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-foreground dark:border-primary/20 dark:bg-primary/10 dark:text-foreground">
                        <div className="flex items-start gap-3">
                          <Images className="mt-0.5 h-5 w-5 shrink-0 text-primary dark:text-primary" />
                          <div>
                            <p className="font-bold">Designed for certificates and visual documents</p>
                            <p className="mt-1 text-xs leading-5 opacity-80">
                              This mode uploads the PDF and uses exact-layout conversion so artwork stays
                              with editable OCR text. The provider may retain an encrypted temporary result
                              for up to 3 hours. Avoid it for confidential files unless cloud processing is approved.
                            </p>
                          </div>
                        </div>
                      </div>

                      {!showCloudKey ? (
                        <button
                          type="button"
                          onClick={() => setShowCloudKey(true)}
                          disabled={busy}
                          className="inline-flex items-center gap-2 text-xs font-bold text-primary transition hover:underline disabled:opacity-50"
                        >
                          <KeyRound className="h-4 w-4" />
                          Use my own ConvertAPI token
                        </button>
                      ) : (
                        <div>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <label htmlFor="pdf-word-cloud-key" className="text-sm font-medium text-foreground">
                              ConvertAPI token
                            </label>
                            <a
                              href="https://www.convertapi.com/a"
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                            >
                              Get a token
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                          <input
                            id="pdf-word-cloud-key"
                            type="password"
                            value={cloudApiKey}
                            onChange={event => setCloudApiKey(event.target.value)}
                            disabled={busy}
                            autoComplete="off"
                            placeholder="Paste token for this conversion"
                            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                          />
                          <p className="mt-2 text-xs text-muted-foreground">
                            Kept only in this page's memory and sent through the DexPDF conversion endpoint.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Footer */}
              <div className="bg-card rounded-2xl border border-border shadow-lg p-6 flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FilenameInput
                    value={outputFileName}
                    onChange={(e) => setOutputFileName(e.target.value)}
                    disabled={busy}
                    placeholder="output"
                    label="Output Filename"
                    helperText="The .docx extension will be added automatically"
                  />

                  <div className="flex items-end">
                    <button
                      onClick={resetFile}
                      disabled={busy}
                      className="w-full px-5 py-2.5 font-medium text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl border border-border transition-colors disabled:opacity-50"
                    >
                      Choose Different File
                    </button>
                  </div>
                </div>

                <button
                  onClick={convert}
                  disabled={busy}
                  className="w-full py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {busy ? (
                    <>
                      <span className="flex items-end gap-1" aria-hidden="true"><span className="dex-bounce-dot bg-current" /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.15s' }} /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.3s' }} /></span>
                      {progressText || `Converting... ${progress}%`}
                    </>
                  ) : (
                    <>
                      <FileOutput className="w-5 h-5" />
                      {conversionMode === 'certificate'
                        ? 'Preserve Layout & Convert'
                        : documentKind === 'scanned' || documentKind === 'mixed'
                          ? 'OCR & Convert to DOCX'
                          : 'Convert to DOCX'}
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </ToolLayout>
  )
}
