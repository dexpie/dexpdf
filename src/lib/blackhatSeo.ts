import { TOOLS } from '@/config/tools'

type ToolLike = (typeof TOOLS)[number]

const SYNONYMS: Record<string, string[]> = {
  merge: ['gabung pdf', 'menggabungkan pdf', 'merge pdf', 'combine pdf', 'satukan file pdf', 'gabung file pdf jadi satu'],
  split: ['pisah pdf', 'memisahkan halaman pdf', 'split pdf', 'potong pdf', 'ambil halaman pdf'],
  compress: ['kompres pdf', 'perkecil ukuran pdf', 'compress pdf', 'kecilkan file pdf', 'reduce pdf size'],
  organize: ['atur halaman pdf', 'urutkan halaman pdf', 'susun pdf', 'organize pdf', 'hapus halaman pdf'],
  rotate: ['putar pdf', 'rotate pdf', 'balik orientasi pdf', 'memutar halaman pdf'],
  watermark: ['watermark pdf', 'tanda air pdf', 'stempel pdf', 'cap pdf online'],
  redact: ['redact pdf', 'blokir teks pdf', 'sensor pdf', 'hapus teks sensitif pdf'],
  pdf2word: ['pdf ke word', 'pdf ke docx', 'konversi pdf ke word', 'ubah pdf jadi word'],
  word2pdf: ['word ke pdf', 'docx ke pdf', 'konversi word ke pdf', 'ubah word jadi pdf'],
  ocr: ['ocr pdf', 'scan pdf jadi teks', 'teks dari gambar pdf', 'ocr bahasa indonesia'],
  signature: ['tanda tangan pdf', 'sign pdf', 'ttd digital pdf', 'bubuhkan tanda tangan'],
  unlock: ['buka password pdf', 'unlock pdf', 'hapus password pdf', 'pdf terkunci'],
  protect: ['kunci pdf', 'protect pdf', 'password pdf', 'amankan pdf'],
  'qr-code': ['qr code generator', 'buat qr code', 'generator qr gratis', 'bikin qr code'],
}

const GENERIC_MODIFIERS = ['online', 'gratis', 'tanpa upload', 'tanpa daftar', 'di browser', 'cepat', 'mudah', '2026']

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  organize: ['pdf organizer', 'atur halaman pdf', 'edit pdf online', 'alat pdf online', 'pdf tools gratis'],
  convert: ['konversi pdf', 'convert pdf online', 'pdf converter', 'konversi dokumen online', 'pdf ke format lain'],
  security: ['keamanan pdf', 'amankan pdf', 'tanda tangan pdf online', 'password pdf', 'tools pdf aman'],
  create: ['buat dokumen online', 'generator online gratis', 'buat pdf online', 'alat kreatif online'],
  utilities: ['tools online gratis', 'utilitas online', 'kalkulator online', 'tool web gratis', 'alat online tanpa daftar'],
}

export function getToolBySlugId(toolId: string) {
  return TOOLS.find(tool => tool.id === toolId) || null
}

export function getToolKeywordVariants(toolOrId: ToolLike | string | null | undefined, limit = 18): string[] {
  const tool = typeof toolOrId === 'string' ? getToolBySlugId(toolOrId) : toolOrId
  if (!tool) return []
  const lowerTitle = tool.title.toLowerCase()
  const synonyms = SYNONYMS[tool.id] || []
  const categoryWords = CATEGORY_KEYWORDS[tool.category] || []
  const variants = new Set<string>()

  variants.add(lowerTitle)
  synonyms.forEach(word => variants.add(word))

  const baseWords = [lowerTitle, ...synonyms.slice(0, 3)]
  for (const base of baseWords) {
    for (const modifier of GENERIC_MODIFIERS) {
      variants.add(`${base} ${modifier}`)
      if (variants.size >= limit) break
    }
    if (variants.size >= limit) break
  }

  ;['cara ' + lowerTitle, lowerTitle + ' indonesia', ...categoryWords, 'dexpdf', 'dexpdf ' + lowerTitle].forEach(word => {
    if (variants.size < limit) variants.add(word)
  })

  return Array.from(variants).slice(0, limit)
}
