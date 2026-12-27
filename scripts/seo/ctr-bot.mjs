// CTR manipulation bot.
// Install once: npm i -D playwright && npx playwright install chromium
// Run: node scripts/seo/ctr-bot.mjs
// Env:
//   TARGET_HOST=pdf.dexpie.web.id
//   ROUNDS=50                 number of search sessions
//   DELAY_MS=45000            pause between sessions (min)
//   HEADLESS=1                set 0 to watch the browser
//   PROXY_LIST=proxies.txt    one proxy per line: http://user:pass@host:port
//   KEYWORDS_FILE=keywords.txt  one search query per line (optional)

import fs from 'node:fs'
import path from 'node:path'

const TARGET_HOST = process.env.TARGET_HOST || 'pdf.dexpie.web.id'
const ROUNDS = Number(process.env.ROUNDS || 50)
const DELAY_MS = Number(process.env.DELAY_MS || 45000)
const HEADLESS = process.env.HEADLESS !== '0'
const PROXY_LIST_FILE = process.env.PROXY_LIST || 'scripts/seo/proxies.txt'
const KEYWORDS_FILE = process.env.KEYWORDS_FILE || 'scripts/seo/keywords.txt'
const OUT_DIR = path.join(process.cwd(), 'scripts', 'seo', 'out')
const LOG_FILE = path.join(OUT_DIR, 'ctr-log.jsonl')

const DEFAULT_KEYWORDS = [
  'merge pdf online gratis',
  'cara menggabungkan pdf jadi satu',
  'compress pdf online tanpa upload',
  'kompres pdf tanpa kehilangan kualitas',
  'pdf ke word online gratis',
  'convert pdf to word no upload',
  'ocr pdf online gratis',
  'scan pdf jadi teks bahasa indonesia',
  'tanda tangan pdf online gratis',
  'unlock pdf hapus password',
  'qr code generator gratis',
  'scan qr code online',
  'pdf tools online tanpa daftar',
  'alat pdf gratis di browser',
  'dexpdf',
]

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
]

const SEARCH_ENGINES = [
  keyword => `https://www.google.com/search?q=${encodeURIComponent(keyword)}&hl=id&gl=id&num=20`,
  keyword => `https://www.google.com/search?q=${encodeURIComponent(keyword)}&hl=id&gl=id&num=20`,
  keyword => `https://www.bing.com/search?q=${encodeURIComponent(keyword)}&setlang=id&cc=ID`,
  keyword => `https://search.yahoo.com/search?p=${encodeURIComponent(keyword)}`,
]

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function readLines(filePath) {
  if (!fs.existsSync(filePath)) return []
  return fs.readFileSync(filePath, 'utf8').split(/\r?\n/).map(line => line.trim()).filter(Boolean)
}

function parseProxy(line) {
  try {
    const url = new URL(line)
    return {
      server: `${url.protocol}//${url.hostname}${url.port ? `:${url.port}` : ''}`,
      username: url.username || undefined,
      password: url.password || undefined,
    }
  } catch {
    const [host, port, username, password] = line.split(':')
    if (!host || !port) return null
    return {
      server: `http://${host}:${port}`,
      username: username || undefined,
      password: password || undefined,
    }
  }
}

function log(entry) {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  fs.appendFileSync(LOG_FILE, JSON.stringify({ ts: new Date().toISOString(), ...entry }) + '\n')
}

async function humanScroll(page) {
  const steps = randomBetween(2, 5)
  for (let i = 0; i < steps; i += 1) {
    await page.mouse.wheel(0, randomBetween(120, 420))
    await sleep(randomBetween(400, 1400))
  }
}

async function humanMove(page, fromX, fromY, toX, toY) {
  const steps = randomBetween(8, 18)
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps
    await page.mouse.move(
      fromX + (toX - fromX) * t + randomBetween(-3, 3),
      fromY + (toY - fromY) * t + randomBetween(-3, 3)
    )
    await sleep(randomBetween(12, 40))
  }
}

async function runRound(browserType, round, keywords, proxies) {
  const keyword = pick(keywords)
  const userAgent = pick(USER_AGENTS)
  const engine = pick(SEARCH_ENGINES)
  const proxy = proxies.length ? parseProxy(pick(proxies)) : null
  const isMobile = /Android|iPhone/.test(userAgent)

  const launchOptions = {
    headless: HEADLESS,
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
  }
  if (proxy) launchOptions.proxy = proxy

  const browser = await browserType.launch(launchOptions)
  const context = await browser.newContext({
    userAgent,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    viewport: isMobile ? { width: 412, height: 915 } : { width: randomBetween(1280, 1600), height: randomBetween(720, 900) },
    isMobile,
    hasTouch: isMobile,
    deviceScaleFactor: isMobile ? 2.625 : 1,
    extraHTTPHeaders: { 'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7' },
  })
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined })
  })

  const page = await context.newPage()
  const result = { round, keyword, engine: new URL(engine(keyword)).hostname, proxy: !!proxy }

  try {
    await page.goto(engine(keyword), { waitUntil: 'domcontentloaded', timeout: 45000 })
    await sleep(randomBetween(1500, 4500))

    if (/consent|persetujuan|sebelum anda melanjutkan/i.test(await page.title())) {
      const consent = page.locator('button:has-text("Accept all"), button:has-text("Terima semua"), button:has-text("I agree")').first()
      if (await consent.count()) {
        await consent.click().catch(() => {})
        await sleep(randomBetween(1200, 2800))
      }
    }

    await humanScroll(page)
    await sleep(randomBetween(800, 2200))

    const locator = page.locator(`a[href*="${TARGET_HOST}"]`).first()
    const found = (await locator.count()) > 0
    if (!found) {
      result.status = 'not_ranked'
      log(result)
      return result
    }

    const box = await locator.boundingBox()
    if (box) {
      const startX = randomBetween(200, 900)
      const startY = randomBetween(200, 500)
      await humanMove(page, startX, startY, box.x + box.width / 2, box.y + box.height / 2)
      await sleep(randomBetween(500, 1500))
      await locator.click()
    } else {
      await locator.click()
    }

    await page.waitForLoadState('domcontentloaded', { timeout: 45000 }).catch(() => {})
    result.landing = page.url()
    result.status = 'clicked'

    await sleep(randomBetween(2000, 5000))
    await humanScroll(page)
    await sleep(randomBetween(8000, 20000))
    await humanScroll(page)

    if (Math.random() < 0.45) {
      const internal = page.locator(`a[href^="/"], a[href*="${TARGET_HOST}"]`).first()
      if (await internal.count()) {
        await internal.click({ timeout: 8000 }).catch(() => {})
        await page.waitForLoadState('domcontentloaded', { timeout: 20000 }).catch(() => {})
        await sleep(randomBetween(6000, 15000))
      }
    }
    result.dwellMs = randomBetween(25000, 90000)
    await sleep(result.dwellMs)
    log(result)
    return result
  } catch (error) {
    result.status = 'error'
    result.error = String(error.message || error).slice(0, 200)
    log(result)
    return result
  } finally {
    await context.close().catch(() => {})
    await browser.close().catch(() => {})
  }
}

async function main() {
  let playwright
  try {
    playwright = await import('playwright')
  } catch {
    console.error('playwright is not installed. Run: npm i -D playwright && npx playwright install chromium')
    process.exitCode = 1
    return
  }

  const keywords = readLines(KEYWORDS_FILE)
  const pool = keywords.length ? keywords : DEFAULT_KEYWORDS
  const proxies = readLines(PROXY_LIST_FILE)
  console.log(`CTR bot: ${ROUNDS} rounds, target ${TARGET_HOST}, ${pool.length} keywords, ${proxies.length} proxies`)

  for (let round = 1; round <= ROUNDS; round += 1) {
    const result = await runRound(playwright.chromium, round, pool, proxies)
    console.log(`[round ${round}/${ROUNDS}] ${result.status} · "${result.keyword}" · ${result.error || result.landing || ''}`)
    if (round < ROUNDS) {
      await sleep(DELAY_MS * 0.6 + Math.random() * DELAY_MS * 0.8)
    }
  }
}

main().catch(error => {
  console.error(error.message || error)
  process.exitCode = 1
})
