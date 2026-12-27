// Live verification for DexPDF's technical SEO setup.
// Run: npm run seo:verify
// Env:
//   SITE_URL=https://pdf.dexpie.web.id
//   CONCURRENCY=12
//   SKIP_FULL=1        only sample 25 sitemap URLs instead of all

const SITE_URL = (process.env.SITE_URL || 'https://pdf.dexpie.web.id').replace(/\/$/, '')
const CONCURRENCY = Math.max(1, Number(process.env.CONCURRENCY || 12))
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
    failures.push(`${name}${detail ? ` - ${detail}` : ''}`)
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

// 1. No cloaking: crawler and human must receive the same HTML
console.log('\n== No cloaking ==')
for (const route of ['/', '/ocr', '/merge']) {
  const human = await get(`${SITE_URL}${route}`)
  const bot = await get(`${SITE_URL}${route}`, GOOGLEBOT)
  const hm = meta(human.text)
  const bm = meta(bot.text)
  check(human.status === 200 && bot.status === 200, `status ${route}`, `human=${human.status} bot=${bot.status}`)
  check(human.text === bot.text, `same HTML ${route}`, `human=${human.text.length}B bot=${bot.text.length}B`)
  check(hm.title === bm.title && hm.canonical === bm.canonical, `same meta ${route}`, `title="${hm.title.slice(0, 60)}"`)
  check(!/data-seo="keyword-soup"/.test(human.text), `no keyword soup ${route}`)
  check(!hm.robots.includes('noindex') && !bm.robots.includes('noindex'), `no noindex ${route}`)
}

const unknown = await get(`${SITE_URL}/this-tool-does-not-exist-xyz`, GOOGLEBOT)
check(unknown.status === 404, 'unknown crawler path 404', `status=${unknown.status}`)

const removedBotPage = await get(`${SITE_URL}/seo/bot`, GOOGLEBOT)
check(removedBotPage.status === 404, 'legacy /seo/bot removed', `status=${removedBotPage.status}`)

// 2. Legacy doorway and static-landing URLs permanently redirect to tool pages
console.log('\n== Legacy 301 redirects ==')
const redirects = [
  ['/lp/merge-online', '/merge'],
  ['/lp/merge-tanpa-upload', '/merge'],
  ['/lp/ocr-gratis', '/ocr'],
  ['/merge.html', '/merge'],
  ['/compress.html', '/compress'],
  ['/sign.html', '/signature'],
]
for (const [path, target] of redirects) {
  const human = await get(`${SITE_URL}${path}`)
  const bot = await get(`${SITE_URL}${path}`, GOOGLEBOT)
  const humanLoc = new URL(human.headers.get('location') || '/', SITE_URL).pathname
  const botLoc = new URL(bot.headers.get('location') || '/', SITE_URL).pathname
  check(
    [301, 308].includes(human.status) && humanLoc === target && bot.status === human.status && botLoc === target,
    `redirect ${path}`,
    `human=${human.status} -> ${humanLoc}; bot=${bot.status} -> ${botLoc}`
  )
}

// 3. robots + IndexNow key
console.log('\n== robots.txt & IndexNow key ==')
const robots = await get(`${SITE_URL}/robots.txt`)
check(robots.status === 200, 'robots.txt status', `status=${robots.status}`)
check(robots.text.includes(`Sitemap: ${SITE_URL}/sitemap.xml`), 'robots.txt sitemap line')
check(robots.text.includes(`Host: ${SITE_URL}`), 'robots.txt host line')
const keyRes = await get(`${SITE_URL}/${INDEXNOW_KEY}.txt`)
check(keyRes.status === 200 && keyRes.text.trim() === INDEXNOW_KEY, 'IndexNow key file', `status=${keyRes.status}`)

// 4. Sitemap: clean URL set, all live
console.log('\n== Sitemap URLs ==')
const sitemapRes = await get(`${SITE_URL}/sitemap.xml`)
check(sitemapRes.status === 200, 'sitemap.xml status', `status=${sitemapRes.status}`)
const locs = [...sitemapRes.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(m => decodeEntities(m[1]))
const uniqueLocs = [...new Set(locs)]
check(locs.length > 0 && uniqueLocs.length === locs.length, 'sitemap unique locs', `${locs.length} locs / ${uniqueLocs.length} unique`)
check(locs.every(u => u.startsWith(SITE_URL)), 'sitemap all URLs use SITE_URL', SITE_URL)
check(!uniqueLocs.some(u => new URL(u).pathname.startsWith('/lp/')), 'sitemap has no /lp/ doorways')
check(
  !uniqueLocs.some(u => {
    const p = new URL(u).pathname
    return p.endsWith('.html') && p !== '/sitemap.html'
  }),
  'sitemap has no legacy static landings'
)
check(uniqueLocs.length <= 200, 'sitemap size under 200 URLs', `${uniqueLocs.length} URLs`)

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
  const key = r.path?.endsWith('.html')
    ? 'static'
    : r.path?.startsWith('/blog/') && r.path !== '/blog'
      ? 'blog'
      : r.path === '/' || ['/blog', '/how-it-works', '/privacy', '/terms'].includes(r.path)
        ? 'pages'
        : 'tools'
  acc[key] = (acc[key] || 0) + 1
  return acc
}, {})
console.log('  breakdown:', JSON.stringify(pathCounts))

const dirtyPages = urlResults.filter(
  r => r.text && (/"@type"\s*:\s*"AggregateRating"/.test(r.text) || /data-seo="keyword-soup"/.test(r.text))
)
check(dirtyPages.length === 0, 'no AggregateRating or keyword soup in checked pages', `${dirtyPages.length} dirty`)
if (dirtyPages.length) console.log('  dirty:', dirtyPages.slice(0, 5).map(x => x.url).join(', '))

// 5. Static HTML sitemap + blog canonicals
console.log('\n== HTML sitemap & blog ==')
const htmlSitemap = urlResults.find(r => r.path === '/sitemap.html' && r.text)
if (htmlSitemap) {
  const m = meta(htmlSitemap.text)
  check(m.canonical === `${SITE_URL}/sitemap.html` && !/noindex/i.test(m.robots), 'sitemap.html canonical', m.canonical)
  check(!htmlSitemap.text.includes('/lp/') && !/"@type"\s*:\s*"AggregateRating"/.test(htmlSitemap.text), 'sitemap.html clean')
} else {
  check(false, 'sitemap.html fetched', 'missing from sitemap check')
}

const blogResults = urlResults.filter(r => r.path?.startsWith('/blog/') && r.path !== '/blog' && r.text)
const badBlog = blogResults.filter(r => meta(r.text).canonical !== r.url)
check(blogResults.length > 0 && badBlog.length === 0, 'blog canonical', `${blogResults.length - badBlog.length}/${blogResults.length}`)

// 6. Structured data on homepage + a tool
console.log('\n== Structured data ==')
const homeRes = await get(`${SITE_URL}/`)
const mergeRes = await get(`${SITE_URL}/merge`)
check(/"@type"\s*:\s*"WebSite"/.test(homeRes.text) && /"@type"\s*:\s*"Organization"/.test(homeRes.text), 'home WebSite+Organization schema')
check(!/"@type"\s*:\s*"AggregateRating"/.test(homeRes.text), 'home has no fake aggregateRating')
check(!/data-seo="keyword-soup"/.test(homeRes.text), 'home has no keyword soup')
check(
  /"@type"\s*:\s*"SoftwareApplication"/.test(mergeRes.text) && /"@type"\s*:\s*"BreadcrumbList"/.test(mergeRes.text),
  'merge tool SoftwareApplication+BreadcrumbList schema'
)
check(!/"@type"\s*:\s*"AggregateRating"/.test(mergeRes.text), 'merge tool has no fake aggregateRating')

// Summary
console.log(`\n== RESULT: ${passed} passed, ${failed} failed ==`)
if (failed) {
  console.log('Failures:')
  failures.forEach(f => console.log(` - ${f}`))
  process.exitCode = 1
}
