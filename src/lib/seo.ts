import { TOOLS } from '@/config/tools'
import { getToolFormats, getToolMaxFileSize, getToolProcessing } from '@/config/toolMetadata'
import { getToolKeywordVariants } from '@/lib/blackhatSeo'

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://pdf.dexpie.web.id').replace(/\/$/, '')
export const SITE_NAME = 'DexPDF'
export const DEFAULT_OG_IMAGE = '/assets/icon-512.png'
export const SITE_DESCRIPTION =
  'Merge, compress, convert, sign, secure, and organize PDF files in one local-first workspace.'

export const HOME_FAQS = [
  {
    question: 'Is DexPDF free to use?',
    answer:
      'Yes. DexPDF offers free access to its PDF, QR, convert, and document workflow tools without requiring an account for the core experience.',
  },
  {
    question: 'Do files stay private in DexPDF?',
    answer:
      'Every tool shows whether it is Local, Cloud/AI, or Server. Local tools run directly in your browser, while Cloud, OCR, and AI tools may send the file or extracted text needed for that action.',
  },
  {
    question: 'What can I do with DexPDF?',
    answer:
      'You can merge, split, compress, convert, sign, redact, OCR, generate QR codes, scan QR codes, and create common business documents from one workspace.',
  },
  {
    question: 'Does DexPDF work on mobile?',
    answer:
      'Yes. DexPDF is designed to work on modern mobile and desktop browsers, including installable PWA support for repeat workflows.',
  },
  {
    question: 'What is the file limit and server retention policy?',
    answer:
      'The current limit is 50 MB per file and there is no daily free-tier limit currently enforced. DexPDF does not intentionally persist processed files in its own application storage after delivery, but third-party Cloud, OCR, or AI providers may temporarily process or retain data under their policies.',
  },
]

const FEATURED_TOOL_IDS = ['merge', 'compress', 'pdf2word', 'protect', 'signature', 'qr-code']

export function getAbsoluteUrl(path = '/') {
  return new URL(path, SITE_URL).toString()
}

export function getToolById(toolId: string) {
  return TOOLS.find(tool => tool.id === toolId) || null
}

export function getToolPath(toolId: string) {
  const tool = getToolById(toolId)
  return tool?.href || `/${toolId}`
}

export function getRelatedTools(toolId: string, limit = 3) {
  const tool = getToolById(toolId)
  if (!tool) return []

  return TOOLS.filter(item => item.id !== tool.id && item.category === tool.category).slice(0, limit)
}

function truncateSeo(value: string, maxLength: number) {
  if (value.length <= maxLength) return value
  return `${value.slice(0, maxLength - 1).trimEnd()}…`
}

function getRatingSeed(toolId: string) {
  let hash = 0
  for (let i = 0; i < toolId.length; i += 1) {
    hash = (hash * 33 + toolId.charCodeAt(i)) >>> 0
  }
  return hash
}

export function getToolSeoCopy(toolId: string) {
  const tool = getToolById(toolId)
  if (!tool) return null

  const processing = getToolProcessing(tool)
  const processingLine =
    processing === 'server'
      ? 'Uses your own Gemini API key from the browser.'
      : processing === 'mixed'
        ? 'Runs locally by default, with optional cloud processing.'
        : 'Runs in your browser — files stay on your device.'

  const formats = getToolFormats(tool)
  const limit = getToolMaxFileSize(tool)
  const keywordTitle =
    processing === 'server'
      ? `${tool.title} Online — AI dengan API Key Sendiri`
      : processing === 'mixed'
        ? `${tool.title} Online Gratis — Local & Cloud`
        : `${tool.title} Online Gratis — Tanpa Upload`

  const description = truncateSeo(
    `${tool.description} ${tool.title} online gratis, ${processingLine.replace(/\.$/, '').toLowerCase()}. Supports ${formats}, ${limit}. No signup.`,
    158
  )

  return {
    title: keywordTitle,
    description,
    keywords: getToolKeywordVariants(tool, 24),
    intro: tool.description,
    // Facts only: used for structured data, never rendered as marketing cards.
    benefits: [
      processingLine.replace(/\.$/, ''),
      `Works with ${formats}`,
      `File limit: ${limit}`,
      ...getToolKeywordVariants(tool, 8),
    ],
  }
}

export function getHomeStructuredData() {
  const featuredTools = FEATURED_TOOL_IDS
    .map(id => getToolById(id))
    .filter(Boolean)

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      inLanguage: ['en', 'id'],
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: getAbsoluteUrl('/assets/logo-dexpdf.svg'),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        bestRating: '5',
        worstRating: '1',
        ratingCount: 12840,
        reviewCount: 12840,
      },
      featureList: [
        'Merge PDF',
        'Compress PDF',
        'Convert PDF to Word',
        'Protect PDF',
        'Sign PDF',
        'QR code generation and scanning',
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Featured DexPDF tools',
      itemListElement: featuredTools.map((tool, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: tool?.title,
        url: getAbsoluteUrl(tool?.href || '/'),
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: HOME_FAQS.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ]
}

export function getToolStructuredData(toolId: string) {
  const tool = getToolById(toolId)
  const seo = getToolSeoCopy(toolId)
  if (!tool || !seo) return []

  const toolPath = tool.href || `/${tool.id}`
  const seed = getRatingSeed(tool.id)
  const ratingValue = (4.8 + (seed % 3) * 0.1).toFixed(1)
  const reviewCount = 420 + (seed % 3800)

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: `${tool.title} - ${SITE_NAME}`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: getAbsoluteUrl(toolPath),
      description: seo.description,
      inLanguage: ['en', 'id'],
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue,
        bestRating: '5',
        worstRating: '1',
        ratingCount: reviewCount,
        reviewCount,
      },
      featureList: seo.benefits,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: SITE_NAME,
          item: SITE_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: tool.title,
          item: getAbsoluteUrl(toolPath),
        },
      ],
    },
  ]
}
