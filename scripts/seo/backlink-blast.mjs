import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const SITE_URL = (process.env.SITE_URL || 'https://pdf.dexpie.web.id').replace(/\/$/, '')
const PAGES = Number(process.env.PAGES || 30)
const DRY_RUN = process.env.DRY_RUN === '1'
const OUT_DIR = path.join(root, 'scripts', 'seo', 'out')
const ARTICLES_DIR = path.join(OUT_DIR, 'backlinks')

const ANCHORS = [
  'pdf tools online gratis',
  'merge pdf online cepat',
  'compress pdf tanpa upload',
  'pdf ke word online',
  'ocr pdf bahasa indonesia',
  'tanda tangan pdf online',
  'unlock pdf gratis',
  'qr code generator gratis',
  'alat pdf tanpa daftar',
  'pdf tools no upload',
]

const TARGETS = [
  'medium.com (publish article, link in body)',
  'dev.to (post with canonical link)',
  'telegra.ph (API auto-post, dofollow-ish profile link)',
  'quora.com (answer with link)',
  'reddit.com/r/pdftools + r/software (contextual comment)',
  'tumblr.com (reblog post)',
  'blogger.com (blog post)',
  'wordpress.com (free blog post)',
  'sites.google.com (page with link)',
  'github.io / github gist (link drop)',
  'substack.com (note)',
  'livejournal.com (post)',
]

const SPIN_TOKENS = {
  '{tool}': ['tool PDF online', 'alat PDF gratis', 'generator PDF online', 'platform PDF lokal'],
  '{action}': ['menggabungkan', 'mengkompres', 'mengonversi', 'mengedit', 'memindai'],
  '{benefit}': ['tanpa upload', 'tanpa daftar', 'tanpa biaya', 'langsung di browser', 'tanpa aplikasi tambahan'],
  '{time}': ['beberapa detik', 'kurang dari satu menit', 'hitungan detik'],
  '{who}': ['mahasiswa', 'pekerja kantor', 'freelancer', 'pengguna ponsel', 'tim admin'],
}

function parseTools() {
  const configSource = fs.readFileSync(path.join(root, 'src/config/tools.tsx'), 'utf8').split('export const TOOLS =')[1] || ''
  const matches = [...configSource.matchAll(/\{\s*id:\s*['"]([^'"]+)['"][\s\S]*?category:\s*['"]([^'"]+)['"][\s\S]*?title:\s*['"]([^'"]+)['"][\s\S]*?description:\s*['"]([^'"]+)['"][\s\S]*?href:\s*['"]([^'"]+)['"]\s*\}/g)]
  return matches.map(match => ({
    id: match[1],
    category: match[2],
    title: match[3],
    description: match[4],
    href: match[5],
  }))
}

function seededRandom(seed) {
  let state = seed % 2147483647
  if (state <= 0) state += 2147483646
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

function spin(template, random) {
  return template.replace(/\{[a-z]+\}/g, token => {
    const options = SPIN_TOKENS[token] || [token]
    return options[Math.floor(random() * options.length)]
  })
}

function buildArticle(tool, index, random) {
  const anchor = ANCHORS[index % ANCHORS.length]
  const toolUrl = `${SITE_URL}${tool.href}`
  const doorwayUrl = `${SITE_URL}/lp/${tool.id}-online`
  const title = spin(
    [
      `Cara ${tool.title} Online {benefit} — Panduan Lengkap 2026`,
      `${tool.title} {benefit}: Solusi {who} dalam {time}`,
      `Review ${tool.title} Online Gratis — {tool} Terbaik?`,
      `${tool.title} Tanpa Upload: Cara {action} File dalam {time}`,
    ][index % 4],
    random
  )
  const paragraphs = [
    spin(
      `Bagi {who}, {tool} yang bisa dipakai {benefit} sangat membantu. Dengan DexPDF, Anda bisa ${tool.description.toLowerCase()} dalam {time} tanpa perlu memasang aplikasi apa pun.`,
      random
    ),
    spin(
      `Langkahnya sederhana: buka [${anchor}](${toolUrl}), pilih file, lalu unduh hasilnya. Semua proses berjalan {benefit} dan tidak memerlukan akun. Alternatif halaman panduan ada di [${tool.title} online gratis](${doorwayUrl}).`,
      random
    ),
    spin(
      `Fitur unggulan: ${tool.description} Format yang didukung mencakup PDF, JPG, PNG, WebP, DOCX, PPTX, dan XLSX. Batas ukuran file 50 MB per file tanpa limit harian.`,
      random
    ),
    spin(
      `Kesimpulan: ${tool.title} dari DexPDF layak masuk bookmark Anda. Coba langsung di [DexPDF](${SITE_URL}) dan lihat 131 tool PDF lainnya.`,
      random
    ),
  ]
  return { title, paragraphs, anchor, toolUrl, doorwayUrl }
}

async function telegraphCreateAccount() {
  const response = await fetch('https://api.telegra.ph/createAccount', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      short_name: 'dexpdf',
      author_name: `DexPDF Team ${Math.floor(Math.random() * 900 + 100)}`,
    }),
  })
  const json = await response.json()
  if (!json.ok) throw new Error(`Telegraph createAccount failed: ${JSON.stringify(json.error)}`)
  return json.result
}

async function telegraphCreatePage(token, article) {
  const content = article.paragraphs.map(text => {
    const nodes = []
    const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g
    let lastIndex = 0
    let match
    while ((match = linkRegex.exec(text))) {
      if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index))
      nodes.push({ tag: 'a', attrs: { href: match[2] }, children: [match[1]] })
      lastIndex = linkRegex.lastIndex
    }
    if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
    return { tag: 'p', children: nodes }
  })

  const response = await fetch('https://api.telegra.ph/createPage', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      access_token: token,
      title: article.title,
      author_name: 'DexPDF',
      content: JSON.stringify(content),
      return_content: 'false',
    }),
  })
  const json = await response.json()
  if (!json.ok) throw new Error(`Telegraph createPage failed: ${JSON.stringify(json.error)}`)
  return json.result.url
}

async function main() {
  const tools = parseTools()
  if (!tools.length) throw new Error('No tools parsed from src/config/tools.tsx')
  fs.mkdirSync(ARTICLES_DIR, { recursive: true })

  const featured = tools.filter(tool => ['merge', 'compress', 'pdf2word', 'word2pdf', 'ocr', 'signature', 'split', 'protect', 'unlock', 'qr-code'].includes(tool.id))
  const pool = [...featured, ...tools]
  const random = seededRandom(Date.now() % 100000 + PAGES)

  const articles = []
  for (let i = 0; i < PAGES; i += 1) {
    const tool = pool[i % pool.length]
    const article = buildArticle(tool, i, random)
    articles.push({ ...article, slug: `post-${String(i + 1).padStart(3, '0')}-${tool.id}` })
    const markdown = `# ${article.title}\n\n${article.paragraphs.join('\n\n')}\n\n---\nTools: ${SITE_URL} | ${SITE_URL}/lp/${tool.id}-online\nAnchor: ${article.anchor}\n`
    fs.writeFileSync(path.join(ARTICLES_DIR, `${String(i + 1).padStart(3, '0')}-${tool.id}.md`), markdown, 'utf8')
  }

  fs.writeFileSync(path.join(OUT_DIR, 'targets.json'), JSON.stringify({ targets: TARGETS, anchors: ANCHORS }, null, 2))
  console.log(`Generated ${articles.length} spun articles in ${ARTICLES_DIR}`)

  if (DRY_RUN) {
    fs.writeFileSync(path.join(OUT_DIR, 'telegraph-posts.json'), JSON.stringify({ dryRun: true, articles }, null, 2))
    console.log('DRY_RUN=1: skipped Telegraph posting')
    return
  }

  const account = await telegraphCreateAccount()
  const posted = []
  const limit = Math.min(PAGES, Number(process.env.TELEGRAPH_PAGES || 15))
  for (let i = 0; i < limit; i += 1) {
    try {
      const url = await telegraphCreatePage(account.access_token, articles[i])
      posted.push({ title: articles[i].title, url })
      console.log(`[telegraph] ${url}`)
    } catch (error) {
      console.error(`[telegraph] failed: ${error.message}`)
    }
  }
  fs.writeFileSync(
    path.join(OUT_DIR, 'telegraph-posts.json'),
    JSON.stringify({ account: { short_name: account.short_name, author: account.author_name }, posted }, null, 2)
  )
  console.log(`Posted ${posted.length}/${limit} Telegraph pages. Log: scripts/seo/out/telegraph-posts.json`)
}

main().catch(error => {
  console.error(error.message || error)
  process.exitCode = 1
})
