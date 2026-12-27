// Keyword rank checker for DexPDF.
// Run: npm run seo:rank
// Env:
//   TARGET_HOST=pdf.dexpie.web.id
//   KEYWORDS_FILE=scripts/seo/keywords.txt   (one keyword per line; defaults below if absent)
//   RANK_ENGINES=bing,ddg,google
//   KEYWORDS_LIMIT=0                          (0 = all keywords)
//   DELAY_MS=1500

import fs from 'node:fs'
import path from 'node:path'

const TARGET_HOST = (process.env.TARGET_HOST || 'pdf.dexpie.web.id').replace(/^www\./, '')
const KEYWORDS_FILE = process.env.KEYWORDS_FILE || 'scripts/seo/keywords.txt'
const ENABLED_ENGINES = (process.env.RANK_ENGINES || 'bing,ddg,google').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
const KEYWORDS_LIMIT = Number(process.env.KEYWORDS_LIMIT || 0)
const DELAY_MS = Number(process.env.DELAY_MS || 1500)
const OUT_DIR = path.join(process.cwd(), 'scripts', 'seo', 'out')
const LOG_FILE = path.join(OUT_DIR, 'rank-history.jsonl')

const DEFAULT_KEYWORDS = [
  'merge pdf online gratis',
  'compress pdf online tanpa upload',
  'pdf ke word online gratis',
  'ocr pdf online gratis',
  'tanda tangan pdf online gratis',
  'unlock pdf hapus password',
  'qr code generator gratis',
  'pdf tools online tanpa daftar',
  'dexpdf',
]

const HUMAN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function readLines(file) {
  if (!fs.existsSync(file)) return []
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(Boolean)
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function decodeEntities(value) {
  return value.replace(/&amp;/g, '&').replace(/&#x2F;/g, '/').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
}

function hostMatches(hostname) {
  return hostname === TARGET_HOST || hostname.endsWith(`.${TARGET_HOST}`)
}

function hostOf(rawUrl) {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

function decodeBing(href) {
  try {
    const u = new URL(href)
    const raw = u.searchParams.get('u') || ''
    if (!raw.startsWith('a1')) return href
    const b64 = raw.slice(2).replace(/-/g, '+').replace(/_/g, '/')
    return atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  } catch {
    return href
  }
}

function decodeDdg(href) {
  try {
    const u = new URL(href, 'https://duckduckgo.com')
    const uddg = u.searchParams.get('uddg')
    return uddg ? decodeURIComponent(uddg) : href
  } catch {
    return href
  }
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: {
      'user-agent': HUMAN,
      'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
      accept: 'text/html,application/xhtml+xml',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(30000),
  })
  return { status: res.status, text: await res.text(), finalUrl: res.url }
}

function isChallenge(text) {
  return /captcha|unusual traffic|verify you are human|sorry\/index|\/sorry\//i.test(text)
}

async function checkBing(keyword) {
  const url = `https://www.bing.com/search?q=${encodeURIComponent(keyword)}&count=30&setlang=id&cc=ID`
  const { status, text } = await fetchHtml(url)
  if (status !== 200) return { status: `http_${status}`, position: null }
  if (isChallenge(text)) return { status: 'blocked', position: null }
  const anchors = [...text.matchAll(/<h2[^>]*>\s*<a[^>]*href="([^"]+)"/gi)].map(m => decodeEntities(m[1]))
  let position = 0
  for (const href of anchors) {
    const decoded = decodeBing(href)
    const host = hostOf(decoded)
    if (!host || host.endsWith('bing.com') || host.endsWith('microsoft.com')) continue
    position += 1
    if (hostMatches(host)) return { status: 'ranked', position, url: decoded }
  }
  return { status: 'not_ranked', position: null, results: position }
}

async function checkDuckDuckGo(keyword) {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(keyword)}`
  const { status, text } = await fetchHtml(url)
  if (status !== 200) return { status: `http_${status}`, position: null }
  if (isChallenge(text)) return { status: 'blocked', position: null }
  const anchors = [...text.matchAll(/<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"/gi)]
    .concat([...text.matchAll(/<a[^>]*href="([^"]+)"[^>]*class="[^"]*result__a[^"]*"/gi)])
    .map(m => decodeEntities(m[1]))
  const seen = new Set()
  let position = 0
  for (const href of anchors) {
    const decoded = decodeDdg(href)
    if (seen.has(decoded)) continue
    seen.add(decoded)
    const host = hostOf(decoded)
    if (!host || host.endsWith('duckduckgo.com')) continue
    position += 1
    if (hostMatches(host)) return { status: 'ranked', position, url: decoded }
  }
  return { status: 'not_ranked', position: null, results: position }
}

async function checkGoogle(keyword) {
  const url = `https://www.google.com/search?q=${encodeURIComponent(keyword)}&hl=id&gl=id&num=20`
  const { status, text, finalUrl } = await fetchHtml(url)
  if (/\/sorry\//i.test(finalUrl) || isChallenge(text)) return { status: 'blocked', position: null, reason: 'captcha/sorry page' }
  if (status !== 200) return { status: `http_${status}`, position: null }
  const anchors = []
  for (const m of text.matchAll(/href="([^"]+)"/gi)) {
    const href = decodeEntities(m[1])
    if (href.startsWith('/url?q=')) {
      const q = href.slice('/url?q='.length).split('&')[0]
      try {
        anchors.push(decodeURIComponent(q))
      } catch {
        anchors.push(q)
      }
    } else if (href.startsWith('http')) {
      anchors.push(href)
    }
  }
  if (anchors.length === 0 || /enablejs|httpservice\/retry|consent\.google/i.test(text)) {
    return { status: 'blocked', position: null, reason: 'JS challenge / no parseable results' }
  }
  const seen = new Set()
  let position = 0
  for (const href of anchors) {
    if (seen.has(href)) continue
    seen.add(href)
    const host = hostOf(href)
    if (!host || host.endsWith('google.com') || host.endsWith('gstatic.com') || host.endsWith('googleusercontent.com')) continue
    position += 1
    if (hostMatches(host)) return { status: 'ranked', position, url: href }
  }
  return { status: 'not_ranked', position: null, results: position }
}

const ENGINES = {
  bing: checkBing,
  ddg: checkDuckDuckGo,
  google: checkGoogle,
}

async function main() {
  let keywords = readLines(KEYWORDS_FILE)
  if (!keywords.length) keywords = DEFAULT_KEYWORDS
  if (KEYWORDS_LIMIT > 0) keywords = keywords.slice(0, KEYWORDS_LIMIT)
  const engines = ENABLED_ENGINES.filter(name => ENGINES[name])
  if (!engines.length) {
    console.error('No valid engines. Use RANK_ENGINES=bing,ddg,google')
    process.exit(1)
  }

  fs.mkdirSync(OUT_DIR, { recursive: true })
  console.log(`Rank check: target ${TARGET_HOST}, ${keywords.length} keywords, engines ${engines.join(', ')}`)

  let ranked = 0
  let checked = 0
  for (const keyword of keywords) {
    const row = { ts: new Date().toISOString(), keyword, results: {} }
    for (const engine of engines) {
      let res
      try {
        res = await ENGINES[engine](keyword)
      } catch (error) {
        const code = error.cause?.code ? ` (${error.cause.code})` : ''
        res = { status: 'error', position: null, error: `${String(error.message || error).slice(0, 100)}${code}` }
      }
      row.results[engine] = res
      checked += 1
      if (res.status === 'ranked') ranked += 1
      const detail = res.status === 'ranked' ? `#${res.position} ${res.url}` : res.error || res.reason || (res.results != null ? `${res.results} results` : '')
      console.log(`[${engine}] ${res.status} | "${keyword}"${detail ? ` | ${detail}` : ''}`)
      await sleep(DELAY_MS)
    }
    fs.appendFileSync(LOG_FILE, `${JSON.stringify(row)}\n`)
  }

  console.log(`\nDone: ${ranked}/${checked} engine checks ranked. Log: ${path.relative(process.cwd(), LOG_FILE)}`)
}

main().catch(error => {
  console.error(error.message || error)
  process.exitCode = 1
})
