import type { Metadata } from 'next'
import './globals.css'
import ClientLayout from '@/components/ClientLayout'
import BottomNav from '@/components/BottomNav'
import SeoKeywordSoup from '@/components/common/SeoKeywordSoup'
import { ThemeProvider } from '@/components/ThemeProvider'
import { cn } from '@/lib/utils'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/seo'

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: `${SITE_NAME} — Free Online PDF Tools, No Upload, Tanpa Daftar`,
        template: `%s | ${SITE_NAME}`,
    },
    description: 'Free online PDF tools that run in your browser: merge, split, compress, convert, OCR, sign, unlock, and 131 tools with no upload, no signup, and no daily limit.',
    keywords: [
        'pdf tools online',
        'alat pdf gratis',
        'merge pdf gratis',
        'split pdf online',
        'compress pdf online',
        'pdf ke word',
        'word ke pdf',
        'ocr pdf online',
        'pdf editor',
        'redact pdf',
        'sign pdf',
        'unlock pdf',
        'qr code generator gratis',
        'scan qr code online',
        'pdf tools tanpa upload',
        'offline pdf tools',
        'dexpdf',
    ],
    authors: [{ name: 'DexPie Team' }],
    creator: 'DexPie',
    publisher: 'DexPie',
    manifest: '/manifest.json',
    icons: {
        icon: [
            { url: '/favicon.ico', sizes: 'any' },
            { url: '/assets/logo-dexpdf.svg', type: 'image/svg+xml' },
        ],
        apple: '/assets/icon-192.png',
    },
    category: 'productivity',
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
        },
    },
    openGraph: {
        title: `${SITE_NAME} - Local-First PDF and QR Workspace`,
        description: SITE_DESCRIPTION,
        url: SITE_URL,
        siteName: SITE_NAME,
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: `${SITE_NAME} - PDF and QR Workspace`,
        description: SITE_DESCRIPTION,
        creator: '@dexpie',
    },
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={cn(
                "min-h-screen bg-background font-sans antialiased"
            )}>
                <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
                    <ClientLayout>
                        {children}
                        <SeoKeywordSoup />
                        <BottomNav />
                    </ClientLayout>
                </ThemeProvider>
            </body>
        </html>
    )
}
