import type { Metadata } from 'next'
import ToolPageClient from '@/components/ToolPageClient'
import ToolInfoSection from '@/components/common/ToolInfoSection'
import {
  getAbsoluteUrl,
  getToolSeoCopy,
  getToolStructuredData,
  SITE_NAME,
} from '@/lib/seo'

const toolId = 'merge'
const seo = getToolSeoCopy(toolId)
const structuredData = getToolStructuredData(toolId)

const ogImage = {
  url: getAbsoluteUrl('/opengraph-image'),
  width: 1200,
  height: 630,
  alt: `Merge PDF — ${SITE_NAME}`,
}

export const metadata: Metadata = {
  title: seo?.title || 'Merge PDF Online',
  description: seo?.description || 'Combine multiple PDFs into one.',
  keywords: seo?.keywords,
  alternates: {
    canonical: getAbsoluteUrl('/merge'),
  },
  openGraph: {
    title: `${seo?.title || 'Merge PDF Online'} | ${SITE_NAME}`,
    description: seo?.description || 'Combine multiple PDFs into one.',
    url: getAbsoluteUrl('/merge'),
    siteName: SITE_NAME,
    locale: 'id_ID',
    type: 'website',
    images: [ogImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${seo?.title || 'Merge PDF Online'} | ${SITE_NAME}`,
    description: seo?.description || 'Combine multiple PDFs into one.',
    images: [ogImage.url],
  },
}

export default function MergePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <ToolPageClient toolId={toolId} />

      <ToolInfoSection toolId={toolId} />
    </>
  )
}
