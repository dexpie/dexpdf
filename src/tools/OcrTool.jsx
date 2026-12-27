import React, { useState, useRef, useEffect } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import { triggerConfetti } from '../utils/confetti'
import { downloadBlob } from '../utils/fileHelpers'
import { configurePdfWorker, describePdfError, isPdfEngineLoadError } from '../utils/pdfWorker'
import ToolLayout from '../components/common/ToolLayout'
import ProcessingAnimation from '../components/common/ProcessingAnimation'
import FileDropZone from '../components/common/FileDropZone'
import ActionButtons from '../components/common/ActionButtons'
import { useTranslation } from 'react-i18next'
import { CheckCircle, AlertTriangle, ChevronLeft, ChevronRight, ChevronDown, Download, FileText } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

configurePdfWorker()

// 🌍 Advanced OCR Languages
const LANGUAGES = [
  { code: 'eng', name: 'English', popular: true },
  { code: 'ind', name: 'Indonesian', popular: true },
  { code: 'spa', name: 'Spanish', popular: true },
  { code: 'fra', name: 'French', popular: true },
  { code: 'deu', name: 'German', popular: true },
  { code: 'chi_sim', name: 'Chinese (Simplified)', popular: true },
  { code: 'jpn', name: 'Japanese', popular: true },
  { code: 'kor', name: 'Korean', popular: true },
  { code: 'ara', name: 'Arabic', popular: true },
  { code: 'por', name: 'Portuguese', popular: true },
  { code: 'rus', name: 'Russian', popular: false },
  { code: 'jav', name: 'Javanese', popular: true },
  { code: 'sun', name: 'Sundanese', popular: false },
  { code: 'tha', name: 'Thai', popular: true },
  { code: 'vie', name: 'Vietnamese', popular: true },
]

export default function OcrTool() {
  const { t } = useTranslation()
  const [file, setFile] = useState(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [language, setLanguage] = useState('eng')
  const [progress, setProgress] = useState(0)
  const [progressText, setProgressText] = useState('')
  const [confidence, setConfidence] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [exportFormat, setExportFormat] = useState('txt')
  const [autoRotate, setAutoRotate] = useState(true)
  const [preprocessMode, setPreprocessMode] = useState('auto') // auto | gentle | strong | off
  const [secondaryLanguage, setSecondaryLanguage] = useState('ind')
  const [preferEmbedded, setPreferEmbedded] = useState(true)
  const [stats, setStats] = useState(null)
  const [sourceInfo, setSourceInfo] = useState('')
  const [ocrMode, setOcrMode] = useState('balanced') // fast, balanced, accurate
  const [selectedPage, setSelectedPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [errorMsg, setErrorMsg] = useState('')
  const [errorNeedsReload, setErrorNeedsReload] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const ocrWorkerRef = useRef(null)
  const ocrWorkerKeyRef = useRef('')
  const paddleRef = useRef(null)
  const paddleKeyRef = useRef('')
  const paddleActualTierRef = useRef('')
  const lastWordsRef = useRef([])

  const getLocalOcrWorker = async () => {
    const langs = [language, secondaryLanguage && secondaryLanguage !== language ? secondaryLanguage : null]
      .filter(Boolean)
    const workerKey = `${langs.join('+')}:${ocrMode}`
    if (ocrWorkerRef.current && ocrWorkerKeyRef.current === workerKey) {
      return ocrWorkerRef.current
    }

    if (ocrWorkerRef.current) {
      await ocrWorkerRef.current.terminate()
      ocrWorkerRef.current = null
    }

    const { createWorker } = await import('tesseract.js')
    // OEM: 0 = legacy engine (fastest), 1 = LSTM only (most accurate for
    // modern fonts), 3 = default LSTM. Balanced uses the default engine on
    // enhanced images rather than the legacy+LSTM auto mode.
    const oem = ocrMode === 'fast' ? 0 : ocrMode === 'accurate' ? 1 : 3
    const worker = await createWorker(langs, oem, {
      logger: (message) => {
        const percent = Math.floor((message.progress || 0) * 100)
        if (message.status === 'recognizing text') {
          setProgress(percent)
          setProgressText(`Recognizing text... ${percent}%`)
        } else if (message.status === 'loading language traineddata') {
          setProgressText(`Loading language data (${langs.join(' + ')})... ${percent}%`)
        } else if (message.status === 'loading tesseract core') {
          setProgressText(`Loading OCR engine... ${percent}%`)
        } else if (message.status === 'initializing tesseract') {
          setProgressText(`Initializing OCR... ${percent}%`)
        }
      }
    })
    await worker.setParameters({
      tessedit_pageseg_mode: '3',
      user_defined_dpi: '300',
      tessedit_preserve_interword_spaces: ocrMode === 'accurate' ? '1' : '0',
    })
    ocrWorkerRef.current = worker
    ocrWorkerKeyRef.current = workerKey
    return worker
  }

  const recognizeLocally = async (canvas, psm = 3) => {
    const worker = await getLocalOcrWorker()
    await worker.setParameters({ tessedit_pageseg_mode: String(psm) })
    // tesseract.js v7 only returns text by default; blocks must be requested
    // explicitly or no word-level data (confidence/boxes/TSV) is available.
    const { data } = await worker.recognize(canvas, {}, { blocks: true })
    // tesseract.js v5 may leave data.words empty and nest words under
    // blocks -> paragraphs -> lines; flatten either shape.
    const nestedWords = (data.blocks || [])
      .flatMap(block => block.paragraphs || [])
      .flatMap(par => par.lines || [])
      .flatMap(line => line.words || [])
    const words = data.words?.length ? data.words : nestedWords
    return {
      text: data.text || '',
      confidence: data.confidence == null ? null : Math.round(data.confidence),
      words,
    }
  }

  // --- PaddleOCR (PP-OCRv6, ONNX) ---
  // Modern detection+recognition pipeline running locally in the browser.
  // Usually far more accurate than Tesseract on real-world scans/photos,
  // at the cost of a one-time model download (cached afterwards).
  const PADDLE_LANG_MAP = {
    eng: 'en', ind: 'id', spa: 'es', fra: 'fr', deu: 'de', por: 'pt', vie: 'vi',
    chi_sim: 'ch', jpn: 'japan', jav: 'id', sun: 'id', kor: 'korean', ara: 'arabic', tha: 'thai', rus: 'ru',
  }

  // Model tier follows the Speed vs Accuracy setting:
  // fast = v6 tiny (~6 MB), balanced/accurate = v6 small (~31 MB).
  // The v6 medium pair (~139 MB total) was evaluated and rejected: the
  // official model CDN throttles those large tarballs so heavily that first
  // use stalls for minutes. Accurate mode instead upscales detection
  // resolution (see textDetLimitSideLen below) with the small model.
  const paddleTier = ocrMode === 'fast' ? 'tiny' : 'small'
  const paddleTierLabel = () => {
    const actual = paddleActualTierRef.current || paddleTier
    if (actual === 'tiny') return '(tiny)'
    return '(small)'
  }

  const getPaddleOcr = async () => {
    const mapped = PADDLE_LANG_MAP[language] || PADDLE_LANG_MAP[secondaryLanguage] || 'en'
    const tier = paddleTier
    const key = `${mapped}:PP-OCRv6_${tier}:${ocrMode}`
    if (paddleRef.current && paddleKeyRef.current === key) return paddleRef.current
    if (paddleRef.current) {
      await paddleRef.current.dispose?.().catch(() => {})
      paddleRef.current = null
      paddleKeyRef.current = ''
      paddleActualTierRef.current = ''
    }
    // Loaded from CDN at runtime: bundling onnxruntime-web through webpack
    // breaks on its import.meta usage, and the SDK already defaults its
    // WASM backend to the same CDN. No server involved either way.
    const { PaddleOCR } = await import(/* webpackIgnore: true */ 'https://cdn.jsdelivr.net/npm/@paddleocr/paddleocr-js@0.4.2/+esm')
    const createForTier = (t) => PaddleOCR.create({
      lang: mapped,
      ocrVersion: 'PP-OCRv6',
      textDetectionModelName: `PP-OCRv6_${t}_det`,
      textRecognitionModelName: `PP-OCRv6_${t}_rec`,
      // Detection input resolution: the SDK defaults roughly to 960px on the
      // long side, which throws away small text on dense pages. Accurate
      // mode detects at up to 2400px (our render target is 3000px).
      textDetLimitSideLen: ocrMode === 'accurate' ? 2400 : ocrMode === 'fast' ? 960 : 1600,
      // Force WASM: the auto path can stall on WebGPU adapter/session
      // setup in some Chromium builds, and the SDK's default WASM CDN
      // version can drift from the ORT version jsDelivr bundles for the
      // SDK - pin wasmPaths to the bundled ORT (1.26.x) to match.
      ortOptions: {
        backend: 'wasm',
        wasmPaths: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.26.0/dist/',
      },
    })

    setProgressText('Loading OCR model...')
    const instance = await createForTier(tier)
    paddleRef.current = instance
    paddleKeyRef.current = key
    paddleActualTierRef.current = tier
    return instance
  }

  const recognizeWithPaddle = async (canvas) => {
    const ocr = await getPaddleOcr()
    setProgressText('Reading text...')
    const [result] = await ocr.predict(canvas)
    const items = (result?.items || []).filter(it => (it.text || '').trim())
    if (!items.length) {
      return { text: '', confidence: null, words: [], wordCount: 0 }
    }

    const annotated = items.map(item => {
      const xs = item.poly.map(p => p.x)
      const ys = item.poly.map(p => p.y)
      const x0 = Math.min(...xs)
      const x1 = Math.max(...xs)
      const y0 = Math.min(...ys)
      const y1 = Math.max(...ys)
      return { item, x0, x1, y0, y1, cy: (y0 + y1) / 2, h: Math.max(1, y1 - y0) }
    })

    // Reading order: group items into lines by vertical center, then sort.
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
    lines.forEach(line => line.items.sort((a, b) => a.x0 - b.x0))

    const text = lines.map(line => line.items.map(a => a.item.text.trim()).join(' ')).join('\n')
    const words = lines.flatMap((line, li) => line.items.map((a, wi) => ({
      text: a.item.text,
      confidence: Math.round((a.item.score || 0) * 100),
      bbox: { x0: Math.round(a.x0), y0: Math.round(a.y0), x1: Math.round(a.x1), y1: Math.round(a.y1) },
      block_num: 1,
      par_num: 1,
      line_num: li + 1,
      word_num: wi + 1,
    })))
    const meanScore = items.reduce((sum, it) => sum + (it.score || 0), 0) / items.length

    return {
      text,
      confidence: Math.round(meanScore * 100),
      words,
      wordCount: text.trim() ? text.trim().split(/\s+/).length : 0,
    }
  }

  // Downscale copy for previews / cloud upload (keeps memory sane).
  const makeCanvasCopy = (canvas, maxLongest = 1100) => {
    const longest = Math.max(canvas.width, canvas.height, 1)
    const scale = Math.min(1, maxLongest / longest)
    const copy = document.createElement('canvas')
    copy.width = Math.max(1, Math.round(canvas.width * scale))
    copy.height = Math.max(1, Math.round(canvas.height * scale))
    const ctx = copy.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, copy.width, copy.height)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(canvas, 0, 0, copy.width, copy.height)
    return copy
  }

  const rotateCanvas = (canvas, degrees) => {
    const deg = ((degrees % 360) + 360) % 360
    const rotated = document.createElement('canvas')
    rotated.width = deg === 90 || deg === 270 ? canvas.height : canvas.width
    rotated.height = deg === 90 || deg === 270 ? canvas.width : canvas.height
    const ctx = rotated.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, rotated.width, rotated.height)
    ctx.translate(rotated.width / 2, rotated.height / 2)
    ctx.rotate((deg * Math.PI) / 180)
    ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2)
    return rotated
  }

  const compositeOnWhite = (r, g, b, a) => {
    if (a >= 255) return [r, g, b]
    const alpha = a / 255
    return [
      r * alpha + 255 * (1 - alpha),
      g * alpha + 255 * (1 - alpha),
      b * alpha + 255 * (1 - alpha),
    ]
  }

  // Image preprocessing variants. "gentle" = grayscale + percentile contrast
  // stretch (safe for photos/colored text). "strong" = sharpen blend +
  // Otsu binarization (best for noisy scans). The caller picks the best
  // scoring result instead of committing to one pipeline blindly.
  const preprocessCanvas = (canvas, strength = 'gentle') => {
    if (strength === 'off') return canvas
    const width = canvas.width
    const height = canvas.height
    const out = document.createElement('canvas')
    out.width = width
    out.height = height
    const ctx = out.getContext('2d', { willReadFrequently: true })
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(canvas, 0, 0)
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data
    const totalPixels = width * height
    const step = Math.max(1, Math.floor(totalPixels / 500000))

    if (strength === 'gentle') {
      const histogram = new Uint32Array(256)
      for (let px = 0; px < totalPixels; px += step) {
        const i = px * 4
        const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
        histogram[gray] += 1
      }
      const sampledTotal = histogram.reduce((a, b) => a + b, 0)
      const percentile = (p) => {
        const target = sampledTotal * p
        let acc = 0
        for (let g = 0; g < 256; g++) {
          acc += histogram[g]
          if (acc >= target) return g
        }
        return 255
      }
      const lo = percentile(0.01)
      const hi = percentile(0.99)
      const range = Math.max(1, hi - lo)
      for (let i = 0; i < data.length; i += 4) {
        const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
        const stretched = Math.min(255, Math.max(0, Math.round(((gray - lo) * 255) / range)))
        data[i] = stretched
        data[i + 1] = stretched
        data[i + 2] = stretched
        data[i + 3] = 255
      }
      ctx.putImageData(imageData, 0, 0)
      return out
    }

    // strong: light sharpen blend, then grayscale + Otsu binarization
    const src = new Uint8ClampedArray(data)
    const gray = new Uint8Array(totalPixels)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x
        const off = idx * 4
        let r = 0
        let g = 0
        let b = 0
        // 3x3 sharpen kernel applied with a 0.7 blend toward the original.
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const cx = Math.min(width - 1, Math.max(0, x + kx))
            const cy = Math.min(height - 1, Math.max(0, y + ky))
            const soff = (cy * width + cx) * 4
            const inCenter = kx === 0 && ky === 0
            const wt = inCenter ? 5 : (kx === 0 || ky === 0 ? -1 : 0)
            if (!wt) continue
            r += src[soff] * wt
            g += src[soff + 1] * wt
            b += src[soff + 2] * wt
          }
        }
        const blend = (orig, conv) => Math.min(255, Math.max(0, Math.round(orig + (conv - orig) * 0.7)))
        const rr = blend(src[off], r)
        const gg = blend(src[off + 1], g)
        const bb = blend(src[off + 2], b)
        gray[idx] = Math.round(0.299 * rr + 0.587 * gg + 0.114 * bb)
      }
    }

    const histogram = new Uint32Array(256)
    for (let px = 0; px < totalPixels; px += step) histogram[gray[px]] += 1
    const sampledTotal = histogram.reduce((a, b) => a + b, 0)
    let sum = 0
    for (let v = 0; v < 256; v++) sum += v * histogram[v]
    let sumB = 0
    let wB = 0
    let maxVariance = 0
    let threshold = 128
    for (let t = 0; t < 256; t++) {
      wB += histogram[t]
      if (wB === 0) continue
      const wF = sampledTotal - wB
      if (wF === 0) break
      sumB += t * histogram[t]
      const mB = sumB / wB
      const mF = (sum - sumB) / wF
      const variance = wB * wF * (mB - mF) * (mB - mF)
      if (variance > maxVariance) {
        maxVariance = variance
        threshold = t
      }
    }

    for (let px = 0; px < totalPixels; px++) {
      const off = px * 4
      const color = gray[px] < threshold + 10 ? 0 : 255
      data[off] = color
      data[off + 1] = color
      data[off + 2] = color
      data[off + 3] = 255
    }
    ctx.putImageData(imageData, 0, 0)
    return out
  }

  // Extracts the embedded text layer of a PDF page (exact text, no OCR).
  // Returns '' when the page is a scanned image without a text layer.
  const extractEmbeddedText = async (page) => {
    const textContent = await page.getTextContent()
    let text = ''
    let lastY = null
    for (const item of textContent.items) {
      if (!item.str && !item.hasEOL) continue
      const y = item.transform ? item.transform[5] : null
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) {
        if (!text.endsWith('\n')) text += '\n'
      } else if (text && !text.endsWith('\n') && !text.endsWith(' ') && item.str && !item.str.startsWith(' ')) {
        text += ' '
      }
      text += item.str || ''
      if (item.hasEOL && !text.endsWith('\n')) text += '\n'
      if (y !== null) lastY = y
    }
    return text.trim()
  }

  const chooseBest = (attempts) => {
    if (!attempts.length) return null
    return attempts.reduce((best, cand) => {
      if (!best) return cand
      const confDiff = (cand.confidence ?? 0) - (best.confidence ?? 0)
      if (confDiff > 1) return cand
      if (confDiff >= -1 && (cand.text || '').trim().length > (best.text || '').trim().length) return cand
      return best
    }, null)
  }

  // Best-of OCR passes: try the most likely pipeline first, and only spend
  // extra passes when confidence/length look weak (balanced/accurate modes).
  const recognizeBest = async (canvas) => {
    const attempts = []
    let gentleCache = null
    let strongCache = null
    const gentle = () => (gentleCache ||= preprocessCanvas(canvas, 'gentle'))
    const strong = () => (strongCache ||= preprocessCanvas(canvas, 'strong'))

    const pass = async (label, variantCanvas, psm) => {
      setProgressText(`Recognizing text (${label})...`)
      const started = Date.now()
      const r = await recognizeLocally(variantCanvas, psm)
      const attempt = { ...r, label, ms: Date.now() - started }
      attempts.push(attempt)
      return attempt
    }

    const weak = (r) => !r || (r.confidence ?? 0) < 78 || (r.words?.length || 0) < 5

    if (preprocessMode !== 'auto') {
      const variant = preprocessMode === 'off' ? canvas : preprocessMode === 'strong' ? strong() : gentle()
      return pass(preprocessMode === 'off' ? 'Original' : preprocessMode === 'strong' ? 'Strong binarize' : 'Gentle contrast', variant, 3)
    }

    if (ocrMode === 'fast') {
      const first = await pass('Original', canvas, 3)
      if ((first.confidence ?? 0) < 45) {
        await pass('Strong binarize', strong(), 6)
      }
      return chooseBest(attempts)
    }

    const first = await pass('Gentle contrast', gentle(), 3)
    if (weak(first)) {
      await pass('Strong binarize', strong(), 3)
      const bestSoFar = chooseBest(attempts)
      if (weak(bestSoFar)) {
        await pass('Single block', gentle(), 6)
      }
    }
    if (ocrMode === 'accurate') {
      let best = chooseBest(attempts)
      if ((best?.confidence ?? 0) < 70) {
        for (const deg of [90, 180, 270]) {
          await pass(`Rotated ${deg}°`, rotateCanvas(gentle(), deg), 3)
        }
        best = chooseBest(attempts)
      }
      return best
    }
    return chooseBest(attempts)
  }


  // 📄 Load single image or PDF page
  const loadImageOrPdf = async (inputFile, pageNum = 1) => {
    const targetFile = inputFile || file
    if (!targetFile) return

    setErrorMsg(''); setSuccessMsg(''); setBusy(true)

    // Declared outside the try block: the finally block below references
    // these, and try-block-scoped `let` bindings are not visible there
    // (that bug threw a ReferenceError on every load and left busy stuck).
    let canvas
    let pdfDocument = null
    let imageUrl = null

    try {
      const isPdf = targetFile.type === 'application/pdf'

      const targetLongest = ocrMode === 'accurate' ? 3000 : ocrMode === 'fast' ? 1600 : 2400

      if (isPdf) {
        const arrayBuffer = await targetFile.arrayBuffer()
        pdfDocument = await pdfjsLib.getDocument(arrayBuffer).promise
        setTotalPages(pdfDocument.numPages)
        const safePageNum = Math.min(Math.max(1, pageNum), pdfDocument.numPages)
        const page = await pdfDocument.getPage(safePageNum)
        const baseViewport = page.getViewport({ scale: 1 })
        const longestSide = Math.max(baseViewport.width, baseViewport.height)

        // Best accuracy is no OCR at all: many PDFs already carry a perfect
        // embedded text layer. Use it when it has real content.
        if (preferEmbedded) {
          const embedded = await extractEmbeddedText(page).catch(() => '')
          if (embedded.replace(/\s/g, '').length >= 80) {
            const previewScale = Math.min(1.5, 1100 / longestSide)
            const previewViewport = page.getViewport({ scale: previewScale })
            const previewCanvas = document.createElement('canvas')
            previewCanvas.width = Math.ceil(previewViewport.width)
            previewCanvas.height = Math.ceil(previewViewport.height)
            const pctx = previewCanvas.getContext('2d')
            pctx.fillStyle = '#ffffff'
            pctx.fillRect(0, 0, previewCanvas.width, previewCanvas.height)
            await page.render({ canvasContext: pctx, viewport: previewViewport }).promise
            setPreviewUrl(previewCanvas.toDataURL('image/jpeg', 0.85))
            lastWordsRef.current = []
            setText(embedded)
            setConfidence(100)
            setStats({ words: embedded.trim().split(/\s+/).filter(Boolean).length, chars: embedded.length, lowConf: 0 })
            setSourceInfo('PDF text layer')
            setSuccessMsg('Used the text already inside this PDF.')
            return
          }
        }

        // Render at a resolution suited to the mode (accurate aims ~350 DPI).
        const renderScale = Math.max(1, targetLongest / longestSide)
        const viewport = page.getViewport({ scale: renderScale })
        canvas = document.createElement('canvas')
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvasContext: ctx, viewport }).promise
      } else {
        setTotalPages(1)
        canvas = document.createElement('canvas')
        let sourceWidth = 0
        let sourceHeight = 0
        let bitmap = null
        try {
          // EXIF-aware decode so phone photos are not OCR'd sideways.
          bitmap = await createImageBitmap(targetFile, { imageOrientation: 'from-image' })
          sourceWidth = bitmap.width
          sourceHeight = bitmap.height
        } catch {
          const img = new Image()
          await new Promise((resolve, reject) => {
            imageUrl = URL.createObjectURL(targetFile)
            img.onload = resolve; img.onerror = reject; img.src = imageUrl
          })
          sourceWidth = img.naturalWidth || img.width
          sourceHeight = img.naturalHeight || img.height
          bitmap = img
        }

        const longestSrc = Math.max(sourceWidth, sourceHeight, 1)
        const scaleFactor = targetLongest / longestSrc
        canvas.width = Math.max(1, Math.round(sourceWidth * scaleFactor))
        canvas.height = Math.max(1, Math.round(sourceHeight * scaleFactor))
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        if (bitmap.close) bitmap.close()
      }

       // Preview shows the ORIGINAL page (downscaled), not the binarized
       // processing variant, so users can judge the source themselves.
       setPreviewUrl(makeCanvasCopy(canvas, 1100).toDataURL('image/jpeg', 0.85))
       await runOcrOnCanvas(canvas)
    } catch (error) {
      setErrorMsg(describePdfError(error, 'Could not open this file.'))
      setErrorNeedsReload(isPdfEngineLoadError(error))
      console.error(error)
    } finally {
      if (pdfDocument) await pdfDocument.destroy().catch(() => {})
      if (imageUrl) URL.revokeObjectURL(imageUrl)
      setBusy(false)
    }
  }

  // OCR execution: PaddleOCR PP-OCRv6 locally, with Tesseract best-of
  // passes only as a silent fallback if Paddle cannot run (model CDN
  // unreachable, unsupported script, no WASM/WebGPU). No server involved.
  const runOcrOnCanvas = async (canvas) => {
    setBusy(true); setProgress(0); setProgressText('Preparing...')
    setErrorMsg(''); setErrorNeedsReload(false); setSuccessMsg('')
    try {
      let result = null
      let source = ''
      try {
        setProgressText('Reading text...')
        result = await recognizeWithPaddle(canvas)
        source = `PaddleOCR v6 · ${paddleTierLabel()}`
        if (result && !(result.text || '').trim()) {
          throw new Error('PaddleOCR found no text')
        }
      } catch (paddleError) {
        console.warn('PaddleOCR failed, falling back to Tesseract:', paddleError)
        setProgressText('Trying another OCR engine...')
        result = await recognizeBest(canvas)
        source = 'Tesseract fallback'
      }

      if (result && (result.text || '').trim()) {
        const words = result.words || []
        lastWordsRef.current = words
        const textValue = result.text
        const wordCount = result.wordCount || words.length || (textValue.trim() ? textValue.trim().split(/\s+/).length : 0)
        const lowConf = words.filter(w => (w.confidence ?? 100) < 60).length
        setConfidence(result.confidence)
        setStats({ words: wordCount, chars: textValue.length, lowConf: words.length ? lowConf : null })
        setSourceInfo(source)
        setText(textValue)
        setSuccessMsg(result.confidence == null
          ? 'OCR complete.'
          : `OCR complete · ${result.confidence}% confidence`)
        triggerConfetti()
        setProgress(100)
      } else {
        throw new Error('No readable text found. Try the Strong enhancement, a different language, or a clearer scan.')
      }
    } catch (error) {
      setErrorMsg(`OCR error: ${error.message}`)
      console.error(error)
    } finally { setBusy(false); setProgressText('') }
  }


  const exportText = () => {
    if (!text) return
    let blob
    let filename = `ocr_result.${exportFormat}`
    const csvField = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    switch (exportFormat) {
      case 'json':
        blob = new Blob([JSON.stringify({
          text,
          confidence,
          language,
          secondaryLanguage: secondaryLanguage || undefined,
          source: sourceInfo || undefined,
          stats: stats || undefined,
          words: lastWordsRef.current.map(w => ({
            text: w.text,
            confidence: w.confidence,
            bbox: { x0: w.bbox?.x0, y0: w.bbox?.y0, x1: w.bbox?.x1, y1: w.bbox?.y1 },
            blockNum: w.block_num,
            parNum: w.par_num,
            lineNum: w.line_num,
            wordNum: w.word_num,
          })),
          timestamp: new Date().toISOString(),
        }, null, 2)], { type: 'application/json' })
        break;
      case 'csv': {
        const csv = `Text,Confidence,Language,Source\n${csvField(text)},${csvField(confidence ?? '')},${csvField(language)},${csvField(sourceInfo)}`
        blob = new Blob([csv], { type: 'text/csv' })
        break;
      }
      case 'tsv': {
        const header = 'level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext'
        const clean = (v) => String(v ?? '').replace(/[\t\r\n]+/g, ' ')
        const rows = lastWordsRef.current.map(w => [
          '5', '1', w.block_num ?? '', w.par_num ?? '', w.line_num ?? '', w.word_num ?? '',
          Math.round(w.bbox?.x0 ?? 0), Math.round(w.bbox?.y0 ?? 0),
          Math.round((w.bbox?.x1 ?? 0) - (w.bbox?.x0 ?? 0)),
          Math.round((w.bbox?.y1 ?? 0) - (w.bbox?.y0 ?? 0)),
          (w.confidence ?? -1).toFixed ? Number(w.confidence).toFixed(2) : w.confidence,
          clean(w.text),
        ].join('\t'))
        blob = new Blob([[header, ...rows].join('\n')], { type: 'text/tab-separated-values' })
        break;
      }
      default: blob = new Blob([text], { type: 'text/plain' });
    }
    downloadBlob(blob, filename)
  }

  const handleFileChange = (files) => {
    const f = files[0]
    if (!f) return
    setFile(f)
    setText('')
    setConfidence(null)
    setStats(null)
    setSourceInfo('')
    lastWordsRef.current = []
    setPreviewUrl(null)
    setErrorMsg('')
    setErrorNeedsReload(false)
    setSuccessMsg('')
    if (selectedPage !== 1) {
      // Let the page-effect load page 1 exactly once.
      setSelectedPage(1)
    } else {
      loadImageOrPdf(f, 1)
    }
  }

  useEffect(() => () => {
    if (ocrWorkerRef.current) {
      ocrWorkerRef.current.terminate()
      ocrWorkerRef.current = null
    }
    if (paddleRef.current) {
      paddleRef.current.dispose?.().catch(() => {})
      paddleRef.current = null
    }
  }, [])

  useEffect(() => {
    if (file && file.type === 'application/pdf' && selectedPage > 0) loadImageOrPdf(file, selectedPage)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reloads only when the page changes; handleFileChange loads new files itself
  }, [selectedPage])

  return (
    <ToolLayout title="OCR (Scan Text)" description={t('tool.ocr_desc', 'Extract text from scans, photos, and PDFs without uploading them.')}>

      {/* Settings */}
      <div className="glass-strong max-w-4xl mx-auto w-full mb-8 rounded-xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="boundary-label">Settings</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            PaddleOCR PP-OCRv6 · on this device
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="ocr-language" className="boundary-label mb-1.5 block">Language</label>
            <select id="ocr-language" value={language} onChange={e => setLanguage(e.target.value)} className="w-full rounded-lg border border-input/70 bg-card px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30">
              {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="ocr-second-language" className="boundary-label mb-1.5 block">Second language</label>
            <select id="ocr-second-language" value={secondaryLanguage} onChange={e => setSecondaryLanguage(e.target.value)} className="w-full rounded-lg border border-input/70 bg-card px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30">
              <option value="">None</option>
              {LANGUAGES.filter(l => l.code !== language).map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="ocr-mode" className="boundary-label mb-1.5 block">Speed vs accuracy</label>
            <select id="ocr-mode" value={ocrMode} onChange={e => setOcrMode(e.target.value)} className="w-full rounded-lg border border-input/70 bg-card px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30">
              <option value="fast">Fast</option>
              <option value="balanced">Balanced</option>
              <option value="accurate">High accuracy</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced(v => !v)}
          aria-expanded={showAdvanced}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
          More options
        </button>

        {showAdvanced && (
          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ocr-enhance" className="boundary-label mb-1.5 block">Image enhancement</label>
              <select id="ocr-enhance" value={preprocessMode} onChange={e => setPreprocessMode(e.target.value)} className="w-full rounded-lg border border-input/70 bg-card px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30">
                <option value="auto">Auto</option>
                <option value="gentle">Gentle (photos)</option>
                <option value="strong">Strong (noisy scans)</option>
                <option value="off">Off</option>
              </select>
            </div>

            <div>
              <span className="boundary-label mb-1.5 block">PDF text layer</span>
              <label className="flex h-[38px] cursor-pointer items-center gap-2.5 rounded-lg border border-input/70 bg-card px-3 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={preferEmbedded}
                  onChange={e => setPreferEmbedded(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Prefer text inside the PDF
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Main OCR Interface */}
      <div className="flex flex-col gap-6">
        <AnimatePresence>
          {errorMsg && (
            <motion.div role="alert" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-destructive/10 text-destructive p-4 rounded-xl border border-destructive/25 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium leading-relaxed">{errorMsg}</p>
                {errorNeedsReload && (
                  <button type="button" onClick={() => window.location.reload()} className="mt-2 text-sm font-bold underline underline-offset-4 hover:opacity-75">
                    Refresh page
                  </button>
                )}
              </div>
            </motion.div>
          )}
          {successMsg && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 p-4 rounded-xl border border-emerald-600/20 flex items-center gap-3">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span className="text-sm font-medium">{successMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {!file ? (
          <FileDropZone
            onFiles={handleFileChange}
            accept=".png,.jpg,.jpeg,.webp,.pdf"
            disabled={busy}
          />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-6"
          >
            {/* Progress Bar */}
            {busy && (
              <div className="glass-strong rounded-xl p-4">
                <ProcessingAnimation label={progressText || 'Processing...'} progress={progress} />
              </div>
            )}

            <div className={`grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6 ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
              {/* Left: Preview */}
              <div className="glass-strong rounded-xl overflow-hidden flex flex-col h-[360px] sm:h-[460px] lg:h-[500px]">
                <div className="flex flex-wrap justify-between items-center gap-2 border-b border-border px-4 py-3">
                  <span className="text-sm font-semibold text-foreground">Original View</span>
                  {file.type === 'application/pdf' && totalPages > 1 && (
                    <div className="flex items-center gap-1 rounded-lg border border-input/70 px-1">
                      <button type="button" aria-label="Previous page" disabled={selectedPage <= 1} onClick={() => setSelectedPage(p => p - 1)} className="rounded p-1 hover:bg-secondary disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
                      <span className="px-2 font-mono text-[11px] text-muted-foreground">{selectedPage}/{totalPages}</span>
                      <button type="button" aria-label="Next page" disabled={selectedPage >= totalPages} onClick={() => setSelectedPage(p => p + 1)} className="rounded p-1 hover:bg-secondary disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 items-center justify-center overflow-auto bg-background/40 p-4">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Preview" className="max-h-full max-w-full rounded object-contain shadow-lg" />
                  ) : (
                    <div className="flex flex-col items-center text-muted-foreground">
                      <FileText className="mb-2 h-12 w-12 opacity-20" />
                      <span className="text-sm">No preview available</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Result */}
              <div className="glass-strong rounded-xl overflow-hidden flex flex-col h-[360px] sm:h-[460px] lg:h-[500px]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                    Extracted Text
                    {confidence != null && (
                      <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${confidence >= 85 ? 'border-primary/25 bg-primary/10 text-primary' : confidence >= 65 ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300' : 'border-destructive/30 bg-destructive/10 text-destructive'}`}>
                        {confidence}%
                      </span>
                    )}
                    {sourceInfo && <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">{sourceInfo}</span>}
                  </span>
                  <select value={exportFormat} onChange={e => setExportFormat(e.target.value)} aria-label="Export format" className="rounded-md border border-input/70 bg-card px-2 py-1 font-mono text-[11px] text-foreground outline-none focus:border-primary">
                    <option value="txt">.txt</option>
                    <option value="json">.json</option>
                    <option value="csv">.csv</option>
                    <option value="tsv">.tsv</option>
                  </select>
                </div>
                <textarea
                  value={text}
                  onChange={e => setText(e.target.value)}
                  className="flex-1 w-full resize-none bg-transparent p-4 font-mono text-sm text-foreground outline-none"
                  placeholder="Text will appear here after processing..."
                />
                {stats && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-4 py-2 font-mono text-[11px] text-muted-foreground">
                    <span>{stats.words} words</span>
                    <span>{stats.chars} chars</span>
                    {stats.lowConf != null && stats.lowConf > 0 && (
                      <span className="text-destructive">{stats.lowConf} low-confidence word{stats.lowConf === 1 ? '' : 's'} — worth a proofread</span>
                    )}
                    {stats.lowConf === 0 && <span className="text-primary">No low-confidence words</span>}
                  </div>
                )}
              </div>
            </div>

            {/* Action Footer */}
            <div className={`glass-strong rounded-xl px-5 py-4 shadow-lg flex flex-wrap justify-between items-center gap-3 max-w-4xl mx-auto w-full ${busy ? '' : 'sticky bottom-4 z-10'}`}>
              <button onClick={() => { setFile(null); setText(''); setConfidence(null); setStats(null); setSourceInfo(''); setSuccessMsg(''); setErrorMsg(''); setErrorNeedsReload(false); setPreviewUrl(null); lastWordsRef.current = [] }} className="font-semibold text-muted-foreground hover:text-foreground transition-colors">Start Over</button>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => loadImageOrPdf(file, selectedPage)}
                  disabled={busy}
                  className="font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  Re-run OCR
                </button>
                <ActionButtons
                  primaryText="Download Result"
                  onPrimary={exportText}
                  loading={busy}
                  disabled={!text}
                  icon={Download}
                />
              </div>
            </div>

          </motion.div>
        )}
      </div>
    </ToolLayout>
  )
}
