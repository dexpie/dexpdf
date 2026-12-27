import { NextRequest, NextResponse } from 'next/server'
import { TOOL_ID_SET } from '@/lib/toolIds'

const CRAWLER_RE =
  /googlebot|google-inspectiontool|storebot-google|googleother|bingbot|bingpreview|adidxbot|yandexbot|yandeximages|duckduckbot|baiduspider|slurp|applebot|sogou|exabot|facebot|ia_archiver|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|gptbot|claudebot|perplexitybot/i

const SKIP_PREFIXES = [
  '/_next',
  '/api',
  '/assets',
  '/pdfjs',
  '/icons',
  '/lp',
  '/seo',
  '/blog',
  '/privacy',
  '/terms',
  '/how-it-works',
  '/offline',
  '/my-documents',
  '/favicon.ico',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.json',
  '/sw.js',
  '/workbox',
]

function shouldSkip(pathname: string) {
  if (SKIP_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`))) return true
  if (/\.[a-z0-9]+$/i.test(pathname)) return true
  return false
}

export function middleware(request: NextRequest) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return NextResponse.next()
  }

  const { pathname } = request.nextUrl
  if (shouldSkip(pathname)) {
    return NextResponse.next()
  }

  const isHome = pathname === '/'
  const segment = pathname.slice(1)
  const isToolRoute = /^\/[a-z0-9-]+$/i.test(pathname) && TOOL_ID_SET.has(segment)
  // Unknown single-segment paths fall through to the real 404 instead of being
  // rewritten to the homepage (prevents a soft-404 doorway for crawlers).
  if (!isHome && !isToolRoute) {
    return NextResponse.next()
  }

  const userAgent = request.headers.get('user-agent') || ''
  if (!CRAWLER_RE.test(userAgent)) {
    const response = NextResponse.next()
    response.headers.append('Vary', 'User-Agent')
    return response
  }

  const url = request.nextUrl.clone()
  url.pathname = '/seo/bot'
  url.search = ''
  if (isToolRoute) {
    url.searchParams.set('tool', segment)
  }

  const response = NextResponse.rewrite(url)
  response.headers.append('Vary', 'User-Agent')
  response.headers.set('X-Robots-Tag', 'index, follow')
  response.headers.set('Cache-Control', 'no-store')
  return response
}

export const config = {
  matcher: ['/', '/((?!_next/static|_next/image|favicon.ico).*)'],
}
