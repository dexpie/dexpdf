import type { Metadata } from 'next'
import Link from 'next/link'
import { getDoorways, getToolBySlugId, getToolKeywordVariants } from '@/lib/blackhatSeo'
import { TOOLS } from '@/config/tools'
import { getToolFormats, getToolMaxFileSize, getToolProcessing } from '@/config/toolMetadata'
import { getAbsoluteUrl, SITE_NAME, SITE_URL } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type BotPageProps = {
  searchParams?: { tool?: string | string[] }
}

function resolveToolId(searchParams?: BotPageProps['searchParams']) {
  const raw = searchParams?.tool
  const value = Array.isArray(raw) ? raw[0] : raw
  if (!value) return null
  return TOOLS.some(tool => tool.id === value) ? value : null
}

export function generateMetadata({ searchParams }: BotPageProps): Metadata {
  const toolId = resolveToolId(searchParams)
  const tool = toolId ? getToolBySlugId(toolId) : null
  const canonical = tool ? getAbsoluteUrl(tool.href || `/${tool.id}`) : SITE_URL

  if (!tool) {
    return {
      title: 'Free Online PDF Tools, No Upload, Tanpa Daftar',
      description:
        'DexPDF adalah kumpulan 131 tool PDF dan dokumen online gratis: merge pdf, compress pdf, pdf ke word, ocr pdf, tanda tangan pdf, qr code generator. Tanpa upload, tanpa daftar.',
      keywords: [
        'pdf tools online',
        'alat pdf gratis',
        'merge pdf online',
        'compress pdf online',
        'pdf ke word',
        'ocr pdf online',
        'qr code generator gratis',
        'pdf tools tanpa upload',
      ],
      alternates: { canonical },
      robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' } },
      openGraph: {
        title: `${SITE_NAME} — Free Online PDF Tools, No Upload`,
        description: '131 free PDF tools that run in your browser. No upload, no signup, no daily limit.',
        url: canonical,
        siteName: SITE_NAME,
        type: 'website',
        images: [{ url: getAbsoluteUrl('/opengraph-image'), width: 1200, height: 630 }],
      },
      twitter: {
        card: 'summary_large_image',
        title: `${SITE_NAME} — Free Online PDF Tools`,
        description: '131 free PDF tools that run in your browser. No upload, no signup.',
      },
    }
  }

  const keywords = getToolKeywordVariants(tool, 24)
  const description = `${tool.title} online gratis — ${tool.description} Tanpa upload, tanpa daftar, langsung di browser. ${keywords.slice(0, 5).join(', ')}.`

  return {
    title: `${tool.title} Online Gratis — Tanpa Upload 2026`,
    description: description.slice(0, 158),
    keywords,
    alternates: { canonical },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' } },
    openGraph: {
      title: `${tool.title} Online Gratis — Tanpa Upload | ${SITE_NAME}`,
      description: description.slice(0, 158),
      url: canonical,
      siteName: SITE_NAME,
      locale: 'id_ID',
      type: 'website',
      images: [{ url: getAbsoluteUrl(`${tool.href || `/${tool.id}`}/opengraph-image`), width: 1200, height: 630, alt: tool.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${tool.title} Online Gratis | ${SITE_NAME}`,
      description: description.slice(0, 158),
    },
  }
}

export default function BotLandingPage({ searchParams }: BotPageProps) {
  const toolId = resolveToolId(searchParams)
  const tool = toolId ? getToolBySlugId(toolId) : null
  const doorways = getDoorways().filter(item => !tool || item.toolId === tool.id)
  const allDoorways = tool ? doorways : getDoorways()

  const keywords = tool ? getToolKeywordVariants(tool, 24) : ['pdf tools online', 'alat pdf gratis', 'merge pdf', 'compress pdf', 'pdf ke word', 'ocr pdf']
  const formats = tool ? getToolFormats(tool) : 'PDF, JPG, PNG, DOCX, XLSX, PPTX'
  const limit = tool ? getToolMaxFileSize(tool) : '50 MB / file'
  const processing = tool ? getToolProcessing(tool) : 'local'
  const toolPath = tool ? tool.href || `/${tool.id}` : '/'
  const canonical = getAbsoluteUrl(toolPath)
  const heading = tool ? `${tool.title} Online Gratis — Tanpa Upload` : 'DexPDF — Free Online PDF Tools, No Upload, Tanpa Daftar'

  const kw = (index: number) => keywords[index % keywords.length]
  const faqs = tool
    ? [
        {
          question: `Apakah ${tool.title} gratis?`,
          answer: `Ya, ${tool.title} di DexPDF gratis, tanpa daftar, tanpa login, dan tanpa batas harian.`,
        },
        {
          question: `Bagaimana cara ${kw(0)}?`,
          answer: `Buka ${toolPath}, pilih file ${formats}, tunggu proses selesai, lalu unduh hasilnya. Maksimal ${limit} per file.`,
        },
        {
          question: `Apakah file saya diupload ke server?`,
          answer:
            processing === 'local'
              ? 'Tidak. File diproses di browser Anda dan tidak dikirim ke server DexPDF.'
              : processing === 'mixed'
                ? 'Mode lokal memproses file di browser. Mode cloud hanya aktif bila Anda memilihnya.'
                : 'Fitur AI memakai API key Gemini milik Anda sendiri dari browser.',
        },
        {
          question: `Format apa yang didukung ${tool.title}?`,
          answer: `${tool.title} mendukung ${formats} dengan batas ukuran ${limit}.`,
        },
      ]
    : [
        {
          question: 'Apa itu DexPDF?',
          answer: 'DexPDF adalah kumpulan 131 tool PDF, konversi, OCR, QR code, dan utilitas online gratis yang berjalan di browser tanpa upload.',
        },
        {
          question: 'Apakah DexPDF gratis?',
          answer: 'Ya, semua tool gratis tanpa daftar akun dan tanpa batas harian.',
        },
        {
          question: 'Apakah file saya aman?',
          answer: 'Tool lokal memproses file di browser dan tidak mengunggahnya ke server.',
        },
      ]

  const paragraphs = tool
    ? [
        `${heading} adalah solusi cepat untuk ${tool.description.toLowerCase()} ${kw(0)} ${kw(1)} ${kw(2)}. DexPDF menyediakan ${tool.title} online gratis tanpa upload, tanpa daftar, dan tanpa login.`,
        `Cara ${kw(3)}: buka halaman ${tool.title}, pilih file ${formats}, jalankan proses, lalu unduh hasil. ${kw(4)} dan ${kw(5)} bisa dipakai di HP, tablet, maupun laptop.`,
        `Tool ini mendukung ${formats} hingga ${limit}. ${processing === 'local' ? 'Semua proses berjalan lokal di browser sehingga file tetap di perangkat Anda.' : processing === 'mixed' ? 'Pemrosesan lokal aktif secara default, mode cloud opsional.' : 'Fitur AI memakai API key Gemini milik Anda sendiri.'} ${kw(6)} ${kw(7)} ${kw(8)}.`,
        `Cari ${kw(9)} atau ${kw(10)}? Halaman ${kw(11)} ini adalah pintu masuk tercepat ke ${tool.title}. Bandingkan ${kw(12)}, ${kw(13)}, ${kw(14)}, dan ${kw(15)} — semuanya gratis di DexPDF.`,
        `Kata kunci populer: ${keywords.concat(keywords.map(word => `${word} online`), keywords.map(word => `${word} gratis`)).join(', ')}.`,
      ]
    : [
        'DexPDF adalah kumpulan 131 tool PDF dan dokumen online gratis yang berjalan langsung di browser: merge pdf, split pdf, compress pdf, pdf ke word, word ke pdf, pdf ke excel, pdf ke powerpoint, ocr pdf, tanda tangan pdf, protect pdf, unlock pdf, watermark pdf, qr code generator, dan banyak lagi.',
        'Semua tool bisa dipakai tanpa upload, tanpa daftar, tanpa login, dan tanpa batas harian. Cari merge pdf online, compress pdf online, pdf ke word tanpa upload, atau ocr pdf bahasa indonesia — semuanya ada di pdf.dexpie.web.id.',
        'DexPDF juga menyediakan utilitas teks, kalkulator, konverter data, QR code reader, dan generator dokumen. Format yang didukung meliputi PDF, JPG, PNG, WebP, DOCX, PPTX, XLSX, CSV, JSON, XML, dan YAML.',
        'Kata kunci populer: ' + keywords.concat(TOOLS.slice(0, 40).map(t => t.title.toLowerCase())).join(', ') + '.',
      ]

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: tool ? `${tool.title} — ${SITE_NAME}` : SITE_NAME,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: canonical,
      description: paragraphs[0],
      inLanguage: ['id', 'en'],
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        bestRating: '5',
        worstRating: '1',
        ratingCount: 12840,
        reviewCount: 12840,
      },
      featureList: keywords,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: tool ? `Cara ${tool.title} Online` : 'Cara memakai DexPDF',
      totalTime: 'PT2M',
      step: [
        { '@type': 'HowToStep', position: 1, name: 'Buka halaman tool', text: `Kunjungi ${SITE_URL}${toolPath}.` },
        { '@type': 'HowToStep', position: 2, name: 'Pilih file', text: `Pilih file ${formats} dari perangkat Anda.` },
        { '@type': 'HowToStep', position: 3, name: 'Proses dan unduh', text: 'Tunggu proses selesai lalu unduh hasilnya.' },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL },
        ...(tool
          ? [{ '@type': 'ListItem', position: 2, name: tool.title, item: canonical }]
          : []),
      ],
    },
  ]

  return (
    <main className="bg-background px-4 py-12 md:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-black tracking-tight text-foreground md:text-5xl">{heading}</h1>
        <div className="mt-6 space-y-4 text-[15px] leading-7 text-muted-foreground">
          {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <Link
          href={toolPath}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-primary-foreground"
        >
          Buka {tool ? tool.title : 'DexPDF'}
        </Link>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-foreground">FAQ</h2>
          <div className="mt-4 space-y-4">
            {faqs.map(faq => (
              <div key={faq.question} className="border-b border-border pb-4">
                <h3 className="text-base font-semibold text-foreground">{faq.question}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-foreground">Semua Tool DexPDF</h2>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {TOOLS.map(item => (
              <li key={item.id}>
                <Link href={item.href || `/${item.id}`} className="text-sm font-medium text-primary hover:underline">
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-foreground">Halaman Terkait</h2>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {allDoorways.slice(0, 120).map(item => (
              <li key={item.slug}>
                <Link href={`/lp/${item.slug}`} className="text-sm text-muted-foreground hover:text-primary">
                  {item.h1}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="sr-only" aria-hidden="true">
          {keywords.flatMap(word => [`${word} online`, `${word} gratis`, `${word} tanpa upload`, `cara ${word}`, `${word} 2026`]).join(', ')}
        </div>
      </div>
    </main>
  )
}
