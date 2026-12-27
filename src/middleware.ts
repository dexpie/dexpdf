import { NextRequest, NextResponse } from 'next/server'
import { TOOL_ID_SET } from '@/lib/toolIds'
import seoPages from '@/config/seoPages.json'

const LEGACY_STATIC_REDIRECTS = new Map(
  Object.entries(seoPages.legacyRedirects).map(([fileName, toolId]) => [`/${fileName}`, `/${toolId}`])
)

const DOORWAY_SUFFIXES = ['-tanpa-upload', '-tanpa-daftar', '-gratis', '-online']

function resolveLegacyDoorway(pathname: string) {
  if (!pathname.startsWith('/lp/')) return null
  const slug = pathname.slice('/lp/'.length)
  for (const suffix of DOORWAY_SUFFIXES) {
    if (!slug.endsWith(suffix)) continue
    const toolId = slug.slice(0, -suffix.length)
    if (TOOL_ID_SET.has(toolId)) return `/${toolId}`
  }
  return null
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const staticTarget = LEGACY_STATIC_REDIRECTS.get(pathname)
  if (staticTarget) {
    return NextResponse.redirect(new URL(staticTarget, request.url), 301)
  }

  const doorwayTarget = resolveLegacyDoorway(pathname)
  if (doorwayTarget) {
    return NextResponse.redirect(new URL(doorwayTarget, request.url), 301)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/', '/((?!_next/static|_next/image|favicon.ico).*)'],
}
