import { TOOLS } from '@/config/tools'
import { getToolFormats, getToolMaxFileSize, getToolProcessing } from '@/config/toolMetadata'

// IndexNow key is mirrored in /public/:key.txt and used by scripts/seo/index-push.mjs.
export const INDEXNOW_KEY = 'd3x9f7k2m8q1v6w4p0z5r3t8y2u7c1b4'

type ToolLike = (typeof TOOLS)[number]

const SYNONYMS: Record<string, string[]> = {
  merge: ['gabung pdf', 'menggabungkan pdf', 'merge pdf', 'combine pdf', 'satukan file pdf', 'gabung file pdf jadi satu'],
  split: ['pisah pdf', 'memisahkan halaman pdf', 'split pdf', 'potong pdf', 'ambil halaman pdf'],
  compress: ['kompres pdf', 'perkecil ukuran pdf', 'compress pdf', 'kecilkan file pdf', 'reduce pdf size'],
  organize: ['atur halaman pdf', 'urutkan halaman pdf', 'susun pdf', 'organize pdf', 'hapus halaman pdf'],
  rotate: ['putar pdf', 'rotate pdf', 'balik orientasi pdf', 'memutar halaman pdf'],
  watermark: ['watermark pdf', 'tanda air pdf', 'stempel pdf', 'cap pdf online'],
  redact: ['redact pdf', 'blokir teks pdf', 'sensor pdf', 'hapus teks sensitif pdf'],
  pdf2word: ['pdf ke word', 'pdf ke docx', 'convert pdf to word', 'ubah pdf jadi word', 'konversi pdf ke word'],
  word2pdf: ['word ke pdf', 'docx ke pdf', 'convert word to pdf', 'ubah docx jadi pdf'],
  pdf2excel: ['pdf ke excel', 'pdf ke csv', 'ekstrak tabel pdf', 'convert pdf to excel'],
  pdf2ppt: ['pdf ke powerpoint', 'pdf ke ppt', 'convert pdf to ppt'],
  pdf2imgs: ['pdf ke jpg', 'pdf ke gambar', 'convert pdf to jpg', 'pdf jadi png'],
  imgs2pdf: ['jpg ke pdf', 'gambar ke pdf', 'png ke pdf', 'foto ke pdf', 'convert image to pdf'],
  ocr: ['ocr pdf', 'ocr online', 'scan ke teks', 'ekstrak teks scan', 'ocr gambar', 'ocr bahasa indonesia'],
  pdf2text: ['pdf ke teks', 'ekstrak teks pdf', 'pdf to text', 'ambil teks pdf'],
  unlock: ['buka pdf terkunci', 'unlock pdf', 'hapus password pdf', 'remove pdf password'],
  protect: ['proteksi pdf', 'kunci pdf dengan password', 'protect pdf', 'enkripsi pdf'],
  signature: ['tanda tangan pdf', 'sign pdf', 'ttd digital pdf', 'tanda tangan elektronik'],
  'qr-code': ['buat qr code', 'qr code generator', 'generator qr code', 'bikin qr code', 'qr code gratis'],
  'qr-reader': ['scan qr code', 'qr code reader', 'baca qr code', 'scan qr online'],
  repair: ['repair pdf', 'perbaiki pdf rusak', 'fix pdf', 'pulihkan pdf'],
}

const GENERIC_MODIFIERS = [
  'online',
  'gratis',
  'free',
  'tanpa upload',
  'no upload',
  'tanpa daftar',
  'tanpa login',
  'cepat',
  'terbaik',
  '2026',
  'di browser',
  'aman',
  'mudah',
  'tanpa aplikasi',
]

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  organize: ['pdf organizer', 'atur halaman pdf', 'edit pdf online', 'alat pdf online', 'pdf tools gratis'],
  convert: ['konversi pdf', 'convert pdf online', 'pdf converter', 'konversi dokumen online', 'pdf ke format lain'],
  security: ['keamanan pdf', 'amankan pdf', 'tanda tangan pdf online', 'password pdf', 'tools pdf aman'],
  create: ['buat dokumen online', 'generator online gratis', 'buat pdf online', 'alat kreatif online'],
  utilities: ['tools online gratis', 'utilitas online', 'kalkulator online', 'tool web gratis', 'alat online tanpa daftar'],
}

const CATEGORY_SENTENCES: Record<string, string[]> = {
  organize: [
    'Atur urutan halaman, gabungkan berkas, atau kecilkan ukuran file dalam hitungan detik.',
    'Semua proses berjalan langsung di browser sehingga tidak perlu memasang aplikasi tambahan.',
  ],
  convert: [
    'Ubah format dokumen tanpa merusak tata letak, paragraf, tabel, maupun gambar.',
    'Cukup pilih file, jalankan konversi, lalu unduh hasilnya.',
  ],
  security: [
    'Kunci, buka, atau beri tanda tangan pada dokumen penting dengan alur yang sederhana.',
    'Proses lokal memastikan file sensitif tetap berada di perangkat Anda.',
  ],
  create: [
    'Buat dokumen, kode QR, atau materi presentasi yang siap dipakai dan dibagikan.',
    'Tersedia opsi kustomisasi agar hasil sesuai kebutuhan Anda.',
  ],
  utilities: [
    'Alat bantu cepat untuk perhitungan, teks, data, dan tugas teknis harian.',
    'Tanpa daftar akun dan tanpa batas pemakaian harian.',
  ],
}

export type DoorwayMode = 'online' | 'gratis' | 'tanpa-upload' | 'tanpa-daftar'

export type Doorway = {
  slug: string
  toolId: string
  mode: DoorwayMode
  title: string
  h1: string
  description: string
  keywords: string[]
  toolPath: string
}

function hashString(value: string) {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return hash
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

function buildDoorway(tool: ToolLike, mode: DoorwayMode): Doorway {
  const toolPath = tool.href || `/${tool.id}`
  const variants = getToolKeywordVariants(tool, 8)
  const keywordLine = variants.slice(0, 4).join(', ')
  const processing = getToolProcessing(tool)
  const formats = getToolFormats(tool)
  const limit = getToolMaxFileSize(tool)

  const modeTitle =
    mode === 'online'
      ? `${tool.title} Online Gratis — Langsung Dipakai di Browser 2026`
      : mode === 'gratis'
        ? `${tool.title} Gratis Tanpa Daftar & Tanpa Login`
        : mode === 'tanpa-upload'
          ? `${tool.title} Tanpa Upload — File Tetap di Perangkat Anda`
          : `${tool.title} Tanpa Daftar — Pakai Langsung Tanpa Akun 2026`

  const modeH1 =
    mode === 'online'
      ? `${tool.title} Online Gratis`
      : mode === 'gratis'
        ? `${tool.title} Gratis Tanpa Daftar`
        : mode === 'tanpa-upload'
          ? `${tool.title} Tanpa Upload`
          : `${tool.title} Tanpa Daftar`

  const modeLine =
    mode === 'online'
      ? `Pakai ${tool.title} online langsung dari browser.`
      : mode === 'gratis'
        ? `Gunakan ${tool.title} gratis tanpa akun dan tanpa langganan.`
        : mode === 'tanpa-upload'
          ? `Jalankan ${tool.title} tanpa upload file ke server.`
          : `Buka ${tool.title} tanpa daftar akun, tanpa login, dan tanpa email.`

  const description = truncate(
    `${modeLine} ${tool.description} ${keywordLine}. Format ${formats}, batas ${limit}${processing === 'local' ? ', diproses lokal' : ''}.`,
    158
  )

  return {
    slug: `${tool.id}-${mode}`,
    toolId: tool.id,
    mode,
    title: modeTitle,
    h1: modeH1,
    description,
    keywords: getToolKeywordVariants(tool, 24),
    toolPath,
  }
}

const DOORWAY_MODES: DoorwayMode[] = ['online', 'gratis', 'tanpa-upload', 'tanpa-daftar']

export function getDoorways(): Doorway[] {
  const doorways: Doorway[] = []
  for (const tool of TOOLS) {
    for (const mode of DOORWAY_MODES) {
      doorways.push(buildDoorway(tool, mode))
    }
  }
  return doorways
}

export function getDoorwayBySlug(slug: string) {
  return getDoorways().find(doorway => doorway.slug === slug) || null
}

function truncate(value: string, length: number) {
  if (value.length <= length) return value
  return `${value.slice(0, length - 1).trimEnd()}…`
}

export function buildDoorwayContent(doorway: Doorway) {
  const tool = getToolBySlugId(doorway.toolId)
  if (!tool) return null
  const seed = hashString(doorway.slug)
  const variants = getToolKeywordVariants(tool, 24)
  const rotated = variants.slice(seed % 5).concat(variants.slice(0, seed % 5))
  const kw = (index: number) => rotated[index % rotated.length]
  const extra = CATEGORY_SENTENCES[tool.category] || CATEGORY_SENTENCES.utilities
  const processing = getToolProcessing(tool)
  const formats = getToolFormats(tool)
  const limit = getToolMaxFileSize(tool)
  const toolPath = doorway.toolPath

  const paragraphs = [
    `${doorway.h1} adalah cara tercepat untuk ${tool.description.toLowerCase()} Tanpa perlu instal aplikasi, tanpa daftar akun, dan tanpa langganan. Buka halaman ${kw(0)}, pilih berkas lewat tombol yang tersedia, lalu ikuti tombol proses sampai hasil siap diunduh.`,
    `Banyak pengguna mencari ${kw(1)} karena ingin hasil instan di HP maupun laptop. Halaman ${doorway.h1.toLowerCase()} ini mendukung ${formats} dengan batas ${limit}. ${processing === 'local' ? 'Karena pemrosesan berjalan di browser, berkas tidak dikirim ke server DexPDF.' : processing === 'mixed' ? 'Mode lokal aktif secara default, sedangkan mode cloud hanya dipakai jika Anda memilihnya.' : 'Fitur AI memakai API key Gemini milik Anda sendiri yang disimpan di browser.'} ${extra[0]}`,
    `Cara pakai ${kw(2)}: buka ${toolPath}, pilih berkas yang akan diproses, tunggu animasi selesai, lalu periksa hasilnya sebelum diunduh. ${extra[1]} Untuk pengguna yang mencari ${kw(3)}, alurnya sama persis dan tidak memerlukan akun.`,
    `Kelebihan ${kw(4)} antara lain kecepatan, kemudahan, dan dukungan untuk file berukuran besar. Jika Anda sering mengerjakan dokumen kantor, sekolah, atau lamaran kerja, simpan halaman ${kw(5)} ini sebagai shortcut agar ${kw(6)} bisa dibuka kapan saja.`,
    `Pertanyaan umum seputar ${kw(7)}: apakah benar gratis? Ya. Apakah ada watermark? Tidak. Apakah file disimpan? ${processing === 'local' ? 'Tidak, file diproses lokal di perangkat Anda.' : processing === 'mixed' ? 'File default diproses lokal; mode cloud opsional.' : 'Hanya teks yang dikirim ke penyedia AI dengan API key Anda sendiri.'} Apakah bisa dipakai di Android dan iPhone? Bisa, asalkan browser modern.`,
  ]

  const faqs = [
    {
      question: `Apakah ${doorway.h1} gratis?`,
      answer: `Ya, ${doorway.h1.toLowerCase()} bisa dipakai gratis tanpa akun, tanpa daftar, dan tanpa batas harian.`,
    },
    {
      question: `Bagaimana cara ${kw(1)}?`,
      answer: `Buka ${toolPath}, pilih file, tunggu proses selesai, lalu unduh hasilnya. Seluruh langkah bisa dilakukan dalam satu halaman.`,
    },
    {
      question: `Format apa saja yang didukung ${doorway.h1.toLowerCase()}?`,
      answer: `Format yang didukung: ${formats}. Batas ukuran file saat ini ${limit}.`,
    },
    {
      question: `Apakah file aman saat memakai ${doorway.h1.toLowerCase()}?`,
      answer:
        processing === 'local'
          ? 'Aman. File diproses langsung di browser dan tidak diunggah ke server DexPDF.'
          : processing === 'mixed'
            ? 'Mode lokal memproses file di browser. Mode cloud hanya aktif bila Anda memilihnya.'
            : 'Fitur AI memakai API key Anda sendiri dan dipanggil dari browser.',
    },
    {
      question: `Di mana lagi saya bisa memakai ${kw(2)}?`,
      answer: `Gunakan halaman utama ${tool.title} di ${toolPath}, atau kunjungi halaman panduan dan alat terkait di DexPDF.`,
    },
  ]

  return {
    paragraphs,
    faqs,
    keywordSoup: rotated,
    formats,
    limit,
  }
}

export function buildKeywordSoup() {
  const phrases = new Set<string>()
  const baseTerms = [
    'pdf tools online',
    'alat pdf gratis',
    'edit pdf online',
    'merge pdf gratis',
    'compress pdf online',
    'pdf ke word',
    'word ke pdf',
    'ocr pdf online',
    'tanda tangan pdf online',
    'buka password pdf',
    'qr code generator gratis',
    'scan qr code online',
    'konversi pdf online',
    'pdf tools tanpa upload',
    'pdf tools no upload',
  ]
  baseTerms.forEach(term => phrases.add(term))

  for (const tool of TOOLS) {
    const lower = tool.title.toLowerCase()
    phrases.add(lower)
    phrases.add(`${lower} online`)
    phrases.add(`${lower} gratis`)
    phrases.add(`cara ${lower}`)
    const synonyms = SYNONYMS[tool.id] || []
    synonyms.forEach(syn => {
      phrases.add(syn)
      phrases.add(`${syn} online`)
    })
  }

  return Array.from(phrases)
}
