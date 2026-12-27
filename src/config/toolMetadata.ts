export type ToolProcessing = 'local' | 'mixed' | 'server'

const MIXED_TOOLS = new Set([
  'pdf2word',
  'word2pdf',
  'ppt2pdf',
  'excel2pdf',
  // 'ocr' is intentionally absent: OCR is now 100% local (PaddleOCR in the
  // browser, Tesseract fallback) with no cloud mode and no server.
])

const SERVER_TOOLS = new Set([
  'chat-pdf',
  'summarize-pdf',
  'translate-pdf',
  'quiz-generator',
])

const FORMAT_BY_TOOL: Record<string, string> = {
  merge: 'PDF',
  split: 'PDF',
  compress: 'PDF',
  pdf2word: 'PDF → DOCX',
  word2pdf: 'DOCX → PDF',
  ppt2pdf: 'PPTX → PDF',
  excel2pdf: 'XLSX → PDF',
  imgs2pdf: 'JPG, PNG, WebP → PDF',
  pdf2imgs: 'PDF → JPG',
  pdf2png: 'PDF → PNG',
  pdf2webp: 'PDF → WebP',
  ocr: 'PDF, JPG, PNG',
  'scan-pdf': 'JPG, PNG, camera',
  'qr-code': 'Text, URL, contact',
  'qr-reader': 'Image, camera',
  'repair-pdf': 'PDF',
  annotate: 'PDF',
  'pdf-info': 'PDF',
  reorder: 'PDF',
  'csv-to-pdf': 'CSV → PDF',
  'excel-to-json': 'XLSX → JSON',
  'data-converter': 'CSV ↔ JSON',
  'xml-json': 'XML ↔ JSON',
  'yaml-json': 'YAML ↔ JSON',
  'image-resizer': 'JPG, PNG, WebP',
  'image-filter': 'JPG, PNG, WebP',
  'image-color-picker': 'JPG, PNG, WebP',
  'blindness-simulator': 'JPG, PNG, WebP',
  'quiz-generator': 'PDF → Quiz',
  'meme-generator': 'JPG, PNG → Image',
}

export function getToolProcessing(toolOrId: { id?: string } | string | null | undefined): ToolProcessing {
  const id = typeof toolOrId === 'string' ? toolOrId : toolOrId?.id
  if (SERVER_TOOLS.has(id || '')) return 'server'
  if (MIXED_TOOLS.has(id || '')) return 'mixed'
  return 'local'
}

export function getToolFormats(toolOrId: { id?: string; category?: string } | string | null | undefined) {
  const id = typeof toolOrId === 'string' ? toolOrId : toolOrId?.id
  const category = typeof toolOrId === 'string' ? undefined : toolOrId?.category
  if (FORMAT_BY_TOOL[id || '']) return FORMAT_BY_TOOL[id || '']
  if (category === 'utilities') return 'Text, code & numbers'
  if (category === 'create') return 'Text & documents'
  return 'PDF, JPG, PNG, DOCX, XLSX, PPTX'
}

export function getToolMaxFileSize(toolOrId: { id?: string; category?: string } | string | null | undefined) {
  const category = typeof toolOrId === 'string' ? undefined : toolOrId?.category
  if (category === 'utilities') return 'No file limit'
  return '50 MB / file'
}

export function getToolProcessingBadges(toolOrId: { id?: string } | string | null | undefined) {
  const processing = getToolProcessing(toolOrId)
  if (processing === 'server') return ['BYOK']
  if (processing === 'mixed') return ['100% Local', 'Cloud opt-in']
  return ['100% Local']
}

export const FREE_TIER_LIMIT_COPY = 'No daily limit. Current file limit is 50 MB per file.'
