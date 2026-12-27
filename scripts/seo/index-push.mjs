import fs from 'node:fs'

const SITE_URL = (process.env.SITE_URL || 'https://pdf.dexpie.web.id').replace(/\/$/, '')
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || 'd3x9f7k2m8q1v6w4p0z5r3t8y2u7c1b4'
const KEY_LOCATION = `${SITE_URL}/${INDEXNOW_KEY}.txt`
const CHUNK_SIZE = 5000

async function loadUrls() {
  const localFile = process.env.URLS_FILE
  if (localFile && fs.existsSync(localFile)) {
    return fs.readFileSync(localFile, 'utf8').split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  }

  const response = await fetch(`${SITE_URL}/sitemap.xml`, { headers: { 'user-agent': 'dexpdf-seo-push/1.0' } })
  if (!response.ok) throw new Error(`Sitemap fetch failed: HTTP ${response.status}`)
  const xml = await response.text()
  const urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(match => match[1].replace(/&amp;/g, '&'))
  if (!urls.length) throw new Error('No URLs found in sitemap.xml')
  return urls
}

async function postJson(endpoint, payload) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  })
  return { endpoint, status: response.status, ok: response.ok }
}

async function ping(url) {
  try {
    const response = await fetch(url, { method: 'GET', headers: { 'user-agent': 'dexpdf-seo-push/1.0' } })
    return { url, status: response.status }
  } catch (error) {
    return { url, status: 'ERR', error: error.message }
  }
}

async function main() {
  const urls = await loadUrls()
  console.log(`Loaded ${urls.length} URLs from ${SITE_URL}`)

  const endpoints = [
    'https://api.indexnow.org/indexnow',
    'https://www.bing.com/indexnow',
    'https://yandex.com/indexnow',
  ]

  for (let i = 0; i < urls.length; i += CHUNK_SIZE) {
    const chunk = urls.slice(i, i + CHUNK_SIZE)
    const payload = {
      host: new URL(SITE_URL).host,
      key: INDEXNOW_KEY,
      keyLocation: KEY_LOCATION,
      urlList: chunk,
    }
    for (const endpoint of endpoints) {
      const result = await postJson(endpoint, payload)
      console.log(`[indexnow] ${result.status} ${endpoint} (${chunk.length} urls)`)
    }
  }

  const pings = await Promise.all([
    ping(`https://www.google.com/ping?sitemap=${encodeURIComponent(`${SITE_URL}/sitemap.xml`)}`),
    ping(`https://www.bing.com/ping?sitemap=${encodeURIComponent(`${SITE_URL}/sitemap.xml`)}`),
    ping(`https://search.yahoo.com/ping?sitemap=${encodeURIComponent(`${SITE_URL}/sitemap.xml`)}`),
  ])
  pings.forEach(item => console.log(`[sitemap-ping] ${item.status} ${item.url}`))
}

main().catch(error => {
  console.error(error.message || error)
  process.exitCode = 1
})
