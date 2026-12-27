import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import {
  buildDoorwayContent,
  getDoorwayBySlug,
  getDoorways,
  getToolBySlugId,
} from '@/lib/blackhatSeo'
import { getAbsoluteUrl, SITE_NAME, SITE_URL } from '@/lib/seo'

export const dynamicParams = false

export function generateStaticParams() {
  return getDoorways().map(doorway => ({ slug: doorway.slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const doorway = getDoorwayBySlug(params.slug)
  if (!doorway) {
    return {
      title: 'Tool Not Found',
      robots: { index: false, follow: false },
    }
  }

  const canonical = getAbsoluteUrl(`/lp/${doorway.slug}`)
  return {
    title: doorway.title,
    description: doorway.description,
    keywords: doorway.keywords,
    alternates: { canonical },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: {
      title: `${doorway.title} | ${SITE_NAME}`,
      description: doorway.description,
      url: canonical,
      siteName: SITE_NAME,
      locale: 'id_ID',
      type: 'website',
      images: [{ url: getAbsoluteUrl('/opengraph-image'), width: 1200, height: 630, alt: doorway.h1 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${doorway.title} | ${SITE_NAME}`,
      description: doorway.description,
      images: [getAbsoluteUrl('/opengraph-image')],
    },
  }
}

export default function DoorwayPage({ params }: { params: { slug: string } }) {
  const doorway = getDoorwayBySlug(params.slug)
  const tool = doorway ? getToolBySlugId(doorway.toolId) : null
  const content = doorway ? buildDoorwayContent(doorway) : null
  if (!doorway || !tool || !content) notFound()

  const canonical = getAbsoluteUrl(`/lp/${doorway.slug}`)
  const seed = doorway.slug.length + doorway.slug.charCodeAt(0)
  const ratingValue = (4.8 + (seed % 3) * 0.1).toFixed(1)
  const reviewCount = 380 + ((seed * 37) % 2400)
  const siblings = getDoorways()
    .filter(item => item.toolId === doorway.toolId && item.slug !== doorway.slug)
    .slice(0, 4)

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: `${doorway.h1} — ${SITE_NAME}`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: canonical,
      description: doorway.description,
      inLanguage: ['id', 'en'],
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue,
        bestRating: '5',
        worstRating: '1',
        ratingCount: reviewCount,
        reviewCount,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: content.faqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: `Cara ${doorway.h1}`,
      totalTime: 'PT2M',
      step: [
        { '@type': 'HowToStep', position: 1, name: 'Buka tool', text: `Buka ${tool.title} di ${SITE_URL}${doorway.toolPath}.` },
        { '@type': 'HowToStep', position: 2, name: 'Pilih file', text: `Pilih file ${content.formats} dari perangkat Anda.` },
        { '@type': 'HowToStep', position: 3, name: 'Proses', text: 'Tunggu proses selesai, lalu unduh hasilnya.' },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: tool.title, item: getAbsoluteUrl(doorway.toolPath) },
        { '@type': 'ListItem', position: 3, name: doorway.h1, item: canonical },
      ],
    },
  ]

  return (
    <main className="bg-background px-4 py-12 md:px-6 md:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <article className="mx-auto max-w-3xl">
        <nav className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-foreground">DexPDF</Link>
          <span className="mx-2">/</span>
          <Link href={doorway.toolPath} className="hover:text-foreground">{tool.title}</Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{doorway.h1}</span>
        </nav>

        <h1 className="mt-5 text-3xl font-black tracking-tight text-foreground md:text-5xl">{doorway.h1}</h1>
        <p className="mt-4 font-serif text-lg leading-8 text-muted-foreground">{doorway.description}</p>

        <Link
          href={doorway.toolPath}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90"
        >
          Buka {tool.title}
          <ArrowRight className="h-4 w-4" />
        </Link>

        <div className="mt-10 space-y-5 text-[15px] leading-7 text-muted-foreground">
          {content.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <ul className="mt-8 grid gap-2 sm:grid-cols-2">
          {['Gratis tanpa daftar akun', 'Langsung di browser', `Format ${content.formats}`, `Batas ${content.limit}`].map(item => (
            <li key={item} className="flex items-center gap-2 text-sm text-foreground">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
              {item}
            </li>
          ))}
        </ul>

        <section className="mt-10">
          <h2 className="text-xl font-bold tracking-tight text-foreground">FAQ — {doorway.h1}</h2>
          <div className="mt-4 divide-y divide-border border-y border-border">
            {content.faqs.map(faq => (
              <details key={faq.question} className="group py-4" open>
                <summary className="cursor-pointer list-none text-sm font-semibold text-foreground">
                  {faq.question}
                </summary>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {siblings.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-bold tracking-tight text-foreground">Halaman terkait</h2>
            <ul className="mt-3 space-y-2">
              {siblings.map(item => (
                <li key={item.slug}>
                  <Link href={`/lp/${item.slug}`} className="text-sm font-semibold text-primary hover:underline">
                    {item.h1}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-8 text-sm text-muted-foreground">
          Kata kunci: {content.keywordSoup.join(', ')}
        </p>
        <div className="sr-only" aria-hidden="true">
          {content.keywordSoup.flatMap(word => [`${word} online`, `${word} gratis`, `${word} 2026`, `cara ${word}`]).join(', ')}
        </div>
      </article>
    </main>
  )
}
