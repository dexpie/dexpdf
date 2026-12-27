// Live verification for the DexPDF black-hat SEO stack.
// Run: npm run seo:verify
// Env:
//   SITE_URL=https://pdf.dexpie.web.id
//   CONCURRENCY=12
//   SKIP_BACKLINKS=1   skip Telegraph link checks
//   SKIP_FULL=1        only sample 25 sitemap URLs instead of all

import fs from 'node:fs'
import path from 'node:path'

const SITE_URL = (process.env.SITE_URL || 'https://pdf.dexpie.web.id').replace(/\/$/, '')
const HOST = new URL(SITE_URL).hostname
const CONCURRENCY = Math.max(1, Number(process.env.CONCURRENCY || 12))
const SKIP_BACKLINKS = process.env.SKIP_BACKLINKS === '1'
const SKIP_FULL = process.env.SKIP_FULL === '1'
const INDEXNOW_KEY = 'd3x9f7k2m8q1v6w4p0z5r3t8y2u7c1b4'

const HUMAN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

let passed = 0
let failed = 0
const failures = []

function check(ok, name, detail = '') {
  if (ok) {
    passed += 1
    console.log(`PASS | ${name}${detail ? ` | ${detail}` : ''}`)
  } else {
    failed += 1
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`)
    console.log(`FAIL | ${name}${detail ? ` | ${detail}` : ''}`)
  }
  return ok
}

async function get(url, ua = HUMAN, redirect = 'manual') {
  const res = await fetch(url, {
    headers: { 'user-agent': ua, 'accept-language': 'id-ID,id;q=0.9,en;q=0.8' },
    redirect,
    signal: AbortSignal.timeout(25000),
  })
  const text = await res.text()
  return { status: res.status, text, headers: res.headers, url }
}

function meta(text) {
  const title = (text.match(/<title>([^<]*)<\/title>/i) || [])[1] || ''
  const canonical = (text.match(/<link rel="canonical" href="([^"]*)"/i) || [])[1] || ''
  const robots = (text.match(/<meta name="robots" content="([^"]*)"/i) || [])[1] || ''
  return { title, canonical, robots }
}

async function mapPool(items, worker, concurrency = CONCURRENCY) {
  const results = new Array(items.length)
  let next = 0
  async function run() {
    while (next < items.length) {
      const index = next
      next += 1
      try {
        results[index] = await worker(items[index], index)
      } catch (error) {
        results[index] = { error: String(error.message || error) }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, run))
  return results
}

function decodeEntities(value) {
  return value.replace(/&amp;/g, '&').replace(/&#x2F;/g, '/')
}

// 1. Cloaking human vs crawler
console.log('\n== Cloaking ==')
const homeHuman = await get(`${SITE_URL}/`)
const homeBot = await get(`${SITE_URL}/`, GOOGLEBOT)
for (const route of ['/', '/ocr', '/merge']) {
  const human = route === '/' ? homeHuman : await get(`${SITE_URL}${route}`)
  const bot = route === '/' ? homeBot : await get(`${SITE_URL}${route}`, GOOGLEBOT)
  const hm = meta(human.text)
  const bm = meta(bot.text)
  check(human.status === 200 && bot.status === 200, `cloak ${route} status`, `human=${human.status} bot=${bot.status}`)
  check(human.text !== bot.text && hm.title !== bm.title, `cloak ${route} different HTML/title`, `human="${hm.title.slice(0, 60)}" bot="${bm.title.slice(0, 60)}"`)
  check((bot.headers.get('x-robots-tag') || '').includes('index'), `cloak ${route} bot X-Robots-Tag`, String(bot.headers.get('x-robots-tag')))
  check(hm.canonical === bm.canonical && hm.canonical.startsWith(SITE_URL), `cloak ${route} canonical`, hm.canonical)
  check(human.text.includes('data-seo="keyword-soup"'), `cloak ${route} keyword soup`)
  check(!hm.robots.includes('noindex') && !bm.robots.includes('noindex'), `cloak ${route} no noindex`)
}

const unknown = await get(`${SITE_URL}/this-tool-does-not-exist-xyz`, GOOGLEBOT)
check(unknown.status === 404, 'unknown crawler path 404', `status=${unknown.status}`)

const doorwayNoCloakHuman = await get(`${SITE_URL}/lp/merge-online`)
const doorwayNoCloakBot = await get(`${SITE_URL}/lp/merge-online`, GOOGLEBOT)
check(
  doorwayNoCloakHuman.status === 200 && doorwayNoCloakBot.status === 200 && doorwayNoCloakHuman.text === doorwayNoCloakBot.text,
  'doorway not cloaked',
  `same=${doorwayNoCloakHuman.text === doorwayNoCloakBot.text}`
)

// 2. robots + IndexNow key
console.log('\n== robots.txt & IndexNow key ==')
const robots = await get(`${SITE_URL}/robots.txt`)
check(robots.status === 200, 'robots.txt status', `status=${robots.status}`)
check(robots.text.includes(`Sitemap: ${SITE_URL}/sitemap.xml`), 'robots.txt sitemap line')
check(robots.text.includes(`Host: ${SITE_URL}`), 'robots.txt host line')
const keyRes = await get(`${SITE_URL}/${INDEXNOW_KEY}.txt`)
check(keyRes.status === 200 && keyRes.text.trim() === INDEXNOW_KEY, 'IndexNow key file', `status=${keyRes.status}`)

// 3. Sitemap + every URL
console.log('\n== Sitemap URLs ==')
const sitemapRes = await get(`${SITE_URL}/sitemap.xml`)
check(sitemapRes.status === 200, 'sitemap.xml status', `status=${sitemapRes.status}`)
const locs = [...sitemapRes.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(m => decodeEntities(m[1]))
const uniqueLocs = [...new Set(locs)]
check(locs.length > 0 && uniqueLocs.length === locs.length, 'sitemap unique locs', `${locs.length} locs / ${uniqueLocs.length} unique`)
check(locs.every(u => u.startsWith(SITE_URL)), 'sitemap all URLs use SITE_URL', SITE_URL)

let urlsToCheck = uniqueLocs
if (SKIP_FULL && urlsToCheck.length > 25) {
  urlsToCheck = [uniqueLocs[0], ...uniqueLocs.slice(-24)]
  console.log(`(sample mode: checking ${urlsToCheck.length} of ${uniqueLocs.length} URLs)`)
}

const urlResults = await mapPool(urlsToCheck, async url => {
  const res = await get(url)
  return { url, status: res.status, text: res.text, path: new URL(url).pathname }
})
const badUrls = urlResults.filter(r => r.error || r.status !== 200)
check(badUrls.length === 0, 'all checked sitemap URLs 200', `${urlResults.length - badUrls.length}/${urlResults.length}`)
if (badUrls.length) console.log('  bad:', badUrls.slice(0, 10).map(x => `${x.url} -> ${x.error || x.status}`).join(', '))

const pathCounts = urlResults.reduce((acc, r) => {
  const key = r.path?.startsWith('/lp/') ? 'doorways'
    : r.path?.endsWith('.html') ? 'static'
      : r.path?.startsWith('/blog/') && r.path !== '/blog' ? 'blog'
        : r.path === '/' || ['/blog', '/how-it-works', '/privacy', '/terms'].includes(r.path) ? 'pages'
          : 'tools'
  acc[key] = (acc[key] || 0) + 1
  return acc
}, {})
console.log('  breakdown:', JSON.stringify(pathCounts))

// 4. Doorway audit (on the fetched HTML)
console.log('\n== Doorway audit ==')
const doorwayResults = urlResults.filter(r => r.path?.startsWith('/lp/') && r.text)
const badDoorways = doorwayResults.filter(r => {
  const m = meta(r.text)
  return !(
    m.canonical === r.url &&
    /"@type"\s*:\s*"FAQPage"/.test(r.text) &&
    /"@type"\s*:\s*"AggregateRating"/.test(r.text) &&
    /"@type"\s*:\s*"BreadcrumbList"/.test(r.text) &&
    !/noindex/i.test(m.robots)
  )
})
check(doorwayResults.length > 0 && badDoorways.length === 0, 'doorways canonical+FAQ+rating+breadcrumb', `${doorwayResults.length - badDoorways.length}/${doorwayResults.length}`)
if (badDoorways.length) console.log('  bad:', badDoorways.slice(0, 5).map(x => x.url).join(', '))

// 5. Static landing pages + blog
console.log('\n== Static landing pages & blog ==')
const staticResults = urlResults.filter(r => r.path?.endsWith('.html') && r.text)
const badStatic = staticResults.filter(r => {
  const m = meta(r.text)
  const isSitemap = r.path === '/sitemap.html'
  return !(
    m.canonical === r.url &&
    !/noindex/i.test(m.robots) &&
    (isSitemap || /AggregateRating/.test(r.text))
  )
})
check(staticResults.length > 0 && badStatic.length === 0, 'static HTML canonical/rating', `${staticResults.length - badStatic.length}/${staticResults.length}`)
if (badStatic.length) console.log('  bad:', badStatic.slice(0, 5).map(x => `${x.url} canon=${meta(x.text).canonical}`).join(', '))

const blogResults = urlResults.filter(r => r.path?.startsWith('/blog/') && r.path !== '/blog' && r.text)
const badBlog = blogResults.filter(r => meta(r.text).canonical !== r.url)
check(blogResults.length > 0 && badBlog.length === 0, 'blog canonical', `${blogResults.length - badBlog.length}/${blogResults.length}`)

// 6. Structured data on homepage + a tool
console.log('\n== Structured data ==')
const homeHtml = homeHuman.text
const botHtml = homeBot.text
check(/"@type"\s*:\s*"AggregateRating"/.test(homeHtml) && /"ratingValue"\s*:\s*"4\.9"/.test(homeHtml), 'home has fake aggregateRating 4.9')
check(/"@type"\s*:\s*"FAQPage"/.test(botHtml) && /"@type"\s*:\s*"HowTo"/.test(botHtml) && /"@type"\s*:\s*"BreadcrumbList"/.test(botHtml), 'bot page has FAQPage+HowTo+BreadcrumbList')
check(/data-seo="keyword-soup"/.test(homeHtml), 'home human has keyword soup')

// 7. Telegraph backlinks (optional)
if (!SKIP_BACKLINKS) {
  console.log('\n== Backlinks (Telegraph) ==')
  const logPath = path.join(process.cwd(), 'scripts', 'seo', 'out', 'telegraph-posts.json')
  if (!fs.existsSync(logPath)) {
    console.log('SKIP | no scripts/seo/out/telegraph-posts.json')
  } else {
    const log = JSON.parse(fs.readFileSync(logPath, 'utf8'))
    const posts = (log.posted || []).filter(p => p.url)
    if (!posts.length) {
      console.log('SKIP | no posted URLs in log')
    } else {
      const postResults = await mapPool(posts, async post => {
        const res = await get(post.url)
        return { url: post.url, status: res.status, hasLink: res.text.includes(HOST) }
      }, 6)
      const good = postResults.filter(p => p.status === 200 && p.hasLink)
      check(good.length === postResults.length, 'Telegraph posts live + link present', `${good.length}/${postResults.length}`)
      if (good.length !== postResults.length) console.log('  bad:', postResults.filter(p => !(p.status === 200 && p.hasLink)).map(p => p.url).join(', '))
    }
  }
}

// Summary
console.log(`\n== RESULT: ${passed} passed, ${failed} failed ==`)
if (failed) {
  console.log('Failures:')
  failures.forEach(f => console.log(` - ${f}`))
  process.exitCode = 1
}
