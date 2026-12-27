import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react'
import { SITE_NAME, SITE_URL } from '@/lib/seo'

export const metadata: Metadata = {
  title: 'Cara Membuat QR Code Gratis dengan Warna, Logo, dan Ukuran Pas',
  description: 'Panduan membuat QR code gratis untuk link, teks, WiFi, atau kontak — lengkap dengan kustomisasi warna, logo, dan cara menguji hasilnya agar selalu bisa discan.',
  alternates: { canonical: `${SITE_URL}/blog/cara-membuat-qr-code-gratis` },
  keywords: ['cara membuat qr code', 'qr code generator gratis', 'bikin qr code online', 'qr code dengan logo', 'qr code wifi'],
}

const FAQS = [
  {
    question: 'Apakah QR code dari DexPDF punya masa berlaku?',
    answer: 'Tidak. QR code yang menyimpan data langsung (link, teks, kontak, WiFi) tidak bergantung pada server kami, jadi tetap bisa discan selama data tujuannya masih aktif.',
  },
  {
    question: 'Apakah boleh menaruh logo di tengah QR code?',
    answer: 'Boleh, tetapi jangan lebih dari sekitar 20–25% luas area. Selalu uji scan setelah logo ditambahkan dan pastikan koreksi error tetap bekerja.',
  },
  {
    question: 'Berapa ukuran cetak minimal QR code?',
    answer: 'Untuk jarak pindai normal, minimal sekitar 2 x 2 cm, dengan sisi paling kecil 1,5 cm. Untuk poster atau spanduk, perbesar agar tiap modul tetap tajam.',
  },
]

export default function QrCodeGuidePage() {
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Cara Membuat QR Code Gratis dengan Warna, Logo, dan Ukuran Pas',
      description: 'Panduan membuat QR code gratis untuk link, teks, WiFi, atau kontak — lengkap dengan kustomisasi warna, logo, dan cara menguji hasilnya agar selalu bisa discan.',
      author: { '@type': 'Organization', name: SITE_NAME },
      publisher: { '@type': 'Organization', name: SITE_NAME },
      datePublished: '2026-12-27',
      dateModified: '2026-12-27',
      mainEntityOfPage: `${SITE_URL}/blog/cara-membuat-qr-code-gratis`,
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
        <p className="mt-8 text-xs font-black uppercase tracking-[0.18em] text-primary">QR Guide · 4 menit</p>
        <h1 className="mt-3 text-4xl font-black tracking-[-0.04em] text-foreground md:text-6xl">Cara Membuat QR Code Gratis</h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">Mau tempel link website di kemasan, bagi password WiFi ke tamu, atau berbagi kontak tanpa mengetik ulang? QR code menyelesaikannya dalam satu pindai — dan Anda bisa membuatnya sendiri secara gratis tanpa akun.</p>

        <div className="mt-8 rounded-xl border border-primary/30 bg-primary/5 p-6">
          <p className="text-sm font-bold text-foreground">Jawaban singkat</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Buka QR Code Studio, pilih jenis data (link, teks, WiFi, kontak), isi detailnya, atur warna dan logo bila perlu, lalu unduh sebagai PNG atau SVG. Semua dibuat di browser, tidak ada data yang dikirim ke server.</p>
          <Link href="/qr-code" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90">Buat QR Code sekarang <ArrowRight className="h-4 w-4" /></Link>
        </div>

        <div className="mt-10 space-y-8 text-[15px] leading-7 text-muted-foreground">
          <section>
            <h2 className="text-2xl font-bold text-foreground">1. Pilih jenis data yang tepat</h2>
            <p className="mt-3">Jenis konten menentukan panjang data dan bentuk QR code. Link biasanya paling fleksibel karena bisa diarahkan ke halaman mana pun dan diubah tujuannya lewat pengalihan bila perlu. Teks cocok untuk catatan singkat yang dibaca langsung dari layar. Untuk WiFi, isi nama jaringan dan password supaya ponsel bisa langsung tersambung. Untuk kartu nama digital, gunakan format kontak.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">2. Buat dan kustomisasi</h2>
            <ol className="mt-4 space-y-3">
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary">1</span>Buka QR Code Studio dan pilih tab jenis data.</li>
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary">2</span>Masukkan URL, teks, atau kredensial WiFi Anda.</li>
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary">3</span>Atur warna, bentuk modul, dan logo bila diperlukan.</li>
              <li className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold text-primary">4</span>Unduh PNG untuk media sosial atau SVG untuk cetak beresolusi tinggi.</li>
            </ol>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">3. Aturan desain agar tetap mudah dipindai</h2>
            <ul className="mt-4 space-y-2">
              {[
                'Kontras tinggi: QR gelap di latar terang paling andal. Hindari kombinasi terang di atas gelap.',
                'Sisakan quiet zone: beri jarak kosong minimal 4 modul di semua sisi.',
                'Logo jangan terlalu besar — sekitar 20% area sudah cukup, dan uji ulang setelah dipasang.',
                'Untuk cetak kecil, jangan gunakan modul terlalu rapat atau gradien tipis.',
                'Ukuran minimal 2 x 2 cm untuk pindai jarak dekat, dan perbesar untuk poster.',
              ].map(item => (
                <li key={item} className="flex gap-3"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />{item}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">4. Selalu uji sebelum dicetak</h2>
            <p className="mt-3">Uji hasil QR code dengan minimal dua ponsel berbeda, baik kamera bawaan maupun aplikasi pemindai. Coba juga pada kondisi cahaya redup dan dari jarak pakai normal. Untuk memindai QR yang sudah tercetak atau ada di gambar, gunakan <Link href="/qr-reader" className="font-bold text-primary">QR Code Reader</Link> yang juga berjalan lokal di browser.</p>
            <p className="mt-3">Kalau QR memuat URL, pastikan halaman tujuannya cepat dibuka di ponsel dan tampil rapi di layar kecil. Untuk menggabungkan QR dengan materi promosi, Anda bisa menempelkan gambar QR ke PDF lewat <Link href="/edit" className="font-bold text-primary">Edit PDF</Link> atau <Link href="/watermark" className="font-bold text-primary">Watermark</Link>.</p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground">5. Gratis dan tanpa server</h2>
            <p className="mt-3">QR Code Studio membuat kode sepenuhnya di browser, jadi data WiFi atau kontak tidak dikirim ke pihak ketiga. Anda bisa membuat QR sebanyak yang diperlukan tanpa login, langganan, atau watermark. Karena data tertanam langsung di dalam kode, QR tetap berfungsi meskipun situs DexPDF sedang tidak dibuka.</p>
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
          <Link href="/qr-code" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">Buat QR Code <ArrowRight className="h-4 w-4" /></Link>
          <Link href="/qr-reader" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground">Scan QR Code</Link>
        </div>
      </article>
    </main>
  )
}
