import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react'
import { SITE_NAME, SITE_URL } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Cara Convert PDF ke Excel / CSV Online Tanpa Upload',
  description: 'Langkah mengubah tabel di PDF menjadi CSV atau Excel yang bisa dihitung ulang — diproses lokal di browser, tanpa daftar dan tanpa upload.',
  alternates: { canonical: `${SITE_URL}/blog/cara-convert-pdf-ke-excel` },
  keywords: ['pdf ke excel', 'pdf ke csv', 'convert pdf to excel', 'ekstrak tabel pdf', 'pdf to excel online gratis'],
}

const FAQS = [
  {
    question: 'Apakah PDF ke CSV di DexPDF gratis?',
    answer: 'Ya, gratis tanpa akun dan tanpa batas harian. File diproses di browser Anda.',
  },
  {
    question: 'Kenapa hasil ekstraksi tabel kadang berantakan?',
    answer: 'Ekstraksi tabel bersifat heuristik: bergantung pada posisi teks di PDF. Tabel dengan garis jelas dan kolom sejajar biasanya terbaca rapi; tabel hasil scan perlu di-OCR lebih dulu.',
  },
  {
    question: 'Bagaimana membuka CSV di Excel?',
    answer: 'Buka Excel, pilih Data > From Text/CSV, pilih file hasil unduhan, lalu atur pemisah kolom (koma) sebelum mengimpor.',
  },
]

export default function PdfToExcelGuidePage() {
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Cara Convert PDF ke Excel / CSV Online Tanpa Upload',
      description: 'Langkah mengubah tabel di PDF menjadi CSV atau Excel yang bisa dihitung ulang — diproses lokal di browser, tanpa daftar dan tanpa upload.',
      author: { '@type': 'Organization', name: SITE_NAME },
      publisher: { '@type': 'Organization', name: SITE_NAME },
      datePublished: '2026-12-27',
      dateModified: '2026-12-27',
      mainEntityOfPage: `${SITE_URL}/blog/cara-convert-pdf-ke-excel`,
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
        <p className="mt-8 text-xs font-black uppercase tracking-[0.18em] text-primary">Convert Guide · 4 menit</p>
        <h1 className="mt-3 text-4xl font-black tracking-[-0.04em] text-foreground md:text-6xl">Cara Convert PDF ke Excel / CSV</h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">Laporan keuangan, daftar harga, atau rekap absensi dari vendor sering datang sebagai PDF. Kalau datanya harus dihitung ulang, menyalin manual satu per satu rawan salah — ubah tabelnya jadi CSV yang siap diimpor ke Excel.</p>

        <div className="mt-8 rounded-xl border border-primary/30 bg-primary/5 p-6">
          <p className="text-sm font-bold text-foreground">Jawaban singkat</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Buka PDF Table to CSV, pilih file PDF, jalankan ekstraksi, lalu unduh CSV. Semua proses berjalan lokal di browser dan tidak memerlukan akun.</p>
          <Link href="/pdf2excel" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90">Coba PDF ke CSV <ArrowRight className="h-4 w-4" /></Link>
        </div>

        <div className="mt-10 space-y-8 text-[15px] leading-7 text-muted-foreground">
          <section>
            <h2 className="text-2xl font-bold text-foreground">1. Pastikan PDF punya lapisan teks</h2>
            <p className="mt-3">Buka PDF di viewer, coba blok beberapa angka. Kalau tidak bisa dipilih, PDF itu hasil scan dan perlu di-OCR dulu. Jalankan <Link href="/ocr" className="font-bold text-primary">OCR</Link> atau baca panduan <Link href="/blog/ocr-pdf-bahasa-indonesia" className="font-bold text-primary">OCR PDF Bahasa Indonesia</Link>, baru lanjut ke ekstraksi tabel.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">2. Jalankan ekstraksi tabel</h2>
            <ol className="mt-4 space-y-3">
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary">1</span>Buka halaman PDF Table to CSV dan seret file PDF.</li>
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary">2</span>Tunggu ekstraksi selesai; teks yang sejajar dalam satu baris dikelompokkan jadi baris CSV.</li>
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary">3</span>Unduh file CSV lalu buka di Excel, Google Sheets, atau aplikasi pengolah angka lain.</li>
            </ol>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">3. Buka CSV dengan benar di Excel</h2>
            <p className="mt-3">Di Windows dengan pengaturan regional Indonesia, Excel kadang mengira pemisah kolomnya titik koma. Supaya rapi, gunakan menu <strong>Data → From Text/CSV</strong>, pilih file hasil unduhan, lalu pastikan delimiter diatur ke koma. Lewat cara ini angka tetap dikenali sebagai angka dan tidak berubah jadi tanggal.</p>
            <ul className="mt-4 space-y-2">
              {[
                'Simpan ulang sebagai .xlsx supaya rumus dan format tidak hilang.',
                'Periksa baris judul: kadang header tabel ikut menjadi data pertama.',
                'Untuk angka berformat 1.234,56 pastikan tipe kolom diatur ke Number sebelum dihitung.',
              ].map(item => (
                <li key={item} className="flex gap-3"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />{item}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">4. Batasan ekstraksi heuristik</h2>
            <p className="mt-3">PDF tidak menyimpan tabel sebagai satu objek terstruktur seperti spreadsheet; yang tersimpan hanyalah potongan teks beserta koordinatnya. Karena itu ekstraksi bekerja dengan mengelompokkan teks berdasarkan posisi baris dan kolom. Hasilnya sangat baik untuk tabel bergaris rapi, tetapi bisa meleset pada tabel bertingkat, sel gabungan, atau halaman dua kolom bercampur cerita. Kalau hasilnya berantakan, coba <Link href="/pdf2text" className="font-bold text-primary">PDF to Text</Link> lalu rapikan di spreadsheet, atau potong dulu halaman yang berisi tabel lewat <Link href="/split" className="font-bold text-primary">Split PDF</Link>.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">5. Privasi data keuangan</h2>
            <p className="mt-3">Laporan gaji dan faktur sebaiknya tidak dikirim ke layanan konversi online yang memproses file di server. Di DexPDF ekstraksi berjalan di browser Anda, jadi isi tabel tidak meninggalkan perangkat dan tetap bisa dipakai saat koneksi terputus setelah halaman dimuat.</p>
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
          <Link href="/pdf2excel" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">Convert PDF ke CSV <ArrowRight className="h-4 w-4" /></Link>
          <Link href="/excel-to-json" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground">Excel ke JSON</Link>
          <Link href="/csv-to-pdf" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground">CSV ke PDF</Link>
        </div>
      </article>
    </main>
  )
}
