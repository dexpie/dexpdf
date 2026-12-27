import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react'
import { SITE_NAME, SITE_URL } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'OCR PDF Bahasa Indonesia — Scan Jadi Teks Tanpa Upload',
  description: 'Cara mengubah scan PDF, foto dokumen, atau gambar menjadi teks yang bisa diedit dengan OCR bahasa Indonesia yang berjalan lokal di browser.',
  alternates: { canonical: `${SITE_URL}/blog/ocr-pdf-bahasa-indonesia` },
  keywords: ['ocr pdf bahasa indonesia', 'ocr online gratis', 'scan pdf jadi teks', 'ekstrak teks scan', 'ocr tanpa upload'],
}

const FAQS = [
  {
    question: 'Apakah OCR di DexPDF gratis?',
    answer: 'Ya. OCR bisa dipakai gratis tanpa akun dan tanpa batas harian, dan model pengenalannya berjalan di browser Anda.',
  },
  {
    question: 'Apakah file scan saya diunggah ke server?',
    answer: 'Tidak. Model OCR PP-OCRv6 dijalankan lokal di browser melalui WebAssembly/WebGPU, jadi gambar dan PDF tidak dikirim ke server DexPDF.',
  },
  {
    question: 'Format apa yang bisa di-OCR?',
    answer: 'Gambar JPG, PNG, WebP, BMP, dan PDF berbasis gambar atau hasil scan. PDF dengan teks digital sebaiknya langsung diambil teksnya lewat PDF to Text.',
  },
]

export default function OcrPdfGuidePage() {
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'OCR PDF Bahasa Indonesia — Scan Jadi Teks Tanpa Upload',
      description: 'Cara mengubah scan PDF, foto dokumen, atau gambar menjadi teks yang bisa diedit dengan OCR bahasa Indonesia yang berjalan lokal di browser.',
      author: { '@type': 'Organization', name: SITE_NAME },
      publisher: { '@type': 'Organization', name: SITE_NAME },
      datePublished: '2026-12-27',
      dateModified: '2026-12-27',
      mainEntityOfPage: `${SITE_URL}/blog/ocr-pdf-bahasa-indonesia`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
  ]

  return (
    <main className="bg-background px-4 py-12 md:px-6 md:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <article className="mx-auto max-w-3xl">
        <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Semua panduan</Link>
        <p className="mt-8 text-xs font-black uppercase tracking-[0.18em] text-primary">OCR Guide · 4 menit</p>
        <h1 className="mt-3 text-4xl font-black tracking-[-0.04em] text-foreground md:text-6xl">OCR PDF Bahasa Indonesia</h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">Dokumen hasil scan biasanya hanya berupa gambar — tidak bisa di-copy, tidak bisa dicari, dan susah diedit. OCR mengubah gambar huruf menjadi teks digital yang bisa Anda salin dan olah.</p>

        <div className="mt-8 rounded-xl border border-primary/30 bg-primary/5 p-6">
          <p className="text-sm font-bold text-foreground">Jawaban singkat</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Buka OCR (Scan Text), pilih bahasa Indonesia, seret file scan atau foto, lalu salin hasil teksnya. Model OCR berjalan di browser Anda, jadi dokumen tidak diunggah ke server.</p>
          <Link href="/ocr" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90">Coba OCR sekarang <ArrowRight className="h-4 w-4" /></Link>
        </div>

        <div className="mt-10 space-y-8 text-[15px] leading-7 text-muted-foreground">
          <section>
            <h2 className="text-2xl font-bold text-foreground">1. Kapan perlu OCR dan kapan tidak</h2>
            <p className="mt-3">Coba blok teks pada PDF Anda. Kalau teks bisa di-copy, berarti PDF sudah punya lapisan teks — pakai <Link href="/pdf2text" className="font-bold text-primary">PDF to Text</Link> supaya lebih cepat dan akurat. OCR baru diperlukan kalau halaman benar-benar berupa gambar: hasil fotokopi, scan KTP, tanda terima, buku lama, atau foto dokumen dari kamera ponsel.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">2. Pilih bahasa yang sesuai</h2>
            <p className="mt-3">Di halaman OCR tersedia pilihan bahasa, termasuk Indonesia, Jawa, dan Sunda, di samping bahasa Inggris. Memilih bahasa yang benar membantu model membedakan huruf yang mirip dan menebak spasi antar kata dengan lebih baik, terutama pada dokumen campuran angka dan teks seperti faktur atau rekening.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">3. Tips supaya hasil OCR rapi</h2>
            <ul className="mt-4 space-y-2">
              {[
                'Scan atau foto dengan resolusi sekitar 300 DPI; terlalu kecil membuat huruf tipis hilang.',
                'Pastikan dokumen tegak — miringkan dulu lewat Rotate PDF kalau perlu.',
                'Gunakan pencahayaan merata dan hindari bayangan tangan di tengah halaman.',
                'Untuk PDF multi-halaman hasil scan, targetkan 150–300 DPI agar waktu proses tetap wajar.',
                'Periksa nama, tanggal, dan nominal karena angka kadang tertukar dengan huruf mirip.',
              ].map(item => (
                <li key={item} className="flex gap-3"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />{item}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">4. OCR di browser, bukan di server</h2>
            <p className="mt-3">DexPDF memakai PaddleOCR PP-OCRv6 yang dimuat dan dijalankan di browser lewat onnxruntime-web. Tidak ada gambar dokumen yang dikirim ke server DexPDF, sehingga scan KTP, NPWP, atau kontrak kerja tidak perlu lewat komputer pihak lain. Konsekuensinya, halaman pertama kali mengambil model beberapa MB dan prosesnya memakai CPU/GPU perangkat Anda sendiri.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">5. Setelah teks didapat</h2>
            <p className="mt-3">Hasil OCR bisa disalin ke Word atau diolah lebih lanjut. Kalau targetnya dokumen tabel, gunakan <Link href="/pdf2excel" className="font-bold text-primary">PDF Table to CSV</Link>. Kalau ingin mengubah seluruh PDF menjadi DOCX, lihat panduan <Link href="/blog/pdf-ke-word-tanpa-rusak-format" className="font-bold text-primary">PDF ke Word Tanpa Format Berantakan</Link>.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">Pertanyaan umum</h2>
            <div className="mt-4 space-y-4">
              {FAQS.map(faq => (
                <div key={faq.question}>
                  <h3 className="font-bold text-foreground">{faq.question}</h3>
                  <p className="mt-1">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap gap-3 border-t border-border pt-6">
          <Link href="/ocr" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">OCR scan sekarang <ArrowRight className="h-4 w-4" /></Link>
          <Link href="/pdf2text" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground">Ambil teks PDF digital</Link>
          <Link href="/how-it-works" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground">Cara proses lokal bekerja</Link>
        </div>
      </article>
    </main>
  )
}
