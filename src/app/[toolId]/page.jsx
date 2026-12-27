import { TOOLS } from '@/config/tools'
import ToolPageClient from '@/components/ToolPageClient'
import ToolInfoSection from '@/components/common/ToolInfoSection'
import { notFound } from 'next/navigation'
import {
    getAbsoluteUrl,
    getToolSeoCopy,
    getToolStructuredData,
    SITE_NAME,
} from '@/lib/seo'

export function generateStaticParams() {
    return TOOLS.map(tool => ({ toolId: tool.id }))
}

export async function generateMetadata({ params }) {
    const tool = TOOLS.find(x => x.id === params.toolId)
    const seo = getToolSeoCopy(params.toolId)

    if (!tool) {
        return {
            title: `${params.toolId.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} - DexPDF`,
            description: 'Free online PDF tool',
            robots: {
                index: false,
                follow: false,
            },
        }
    }

    const toolPath = tool.href || `/${tool.id}`
    const ogImage = {
        url: getAbsoluteUrl(`${toolPath}/opengraph-image`),
        width: 1200,
        height: 630,
        alt: `${tool.title} — ${SITE_NAME}`,
    }

    return {
        title: seo?.title || `${tool.title} - DexPDF`,
        description: seo?.description || tool.description,
        keywords: seo?.keywords || [tool.title.toLowerCase(), 'pdf tools', 'dexpdf'],
        alternates: {
            canonical: getAbsoluteUrl(toolPath),
        },
        openGraph: {
            title: `${seo?.title || tool.title} | ${SITE_NAME}`,
            description: seo?.description || tool.description,
            url: getAbsoluteUrl(toolPath),
            siteName: SITE_NAME,
            locale: 'id_ID',
            type: 'website',
            images: [ogImage],
        },
        twitter: {
            card: 'summary_large_image',
            title: `${seo?.title || tool.title} | ${SITE_NAME}`,
            description: seo?.description || tool.description,
            images: [ogImage.url],
        },
    }
}

export default function Page({ params }) {
    const tool = TOOLS.find(x => x.id === params.toolId)
    const seo = getToolSeoCopy(params.toolId)

    if (!tool || !seo) {
        notFound()
    }

    const structuredData = getToolStructuredData(params.toolId)

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />

            <ToolPageClient toolId={params.toolId} />

            <ToolInfoSection toolId={params.toolId} />
        </>
    )
}
