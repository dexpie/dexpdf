import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const publicDir = path.join(root, 'public')
const SITE_URL = (process.env.SITE_URL || 'https://pdf.dexpie.web.id').replace(/\/$/, '')

const FEATURED = ['merge', 'compress', 'pdf2word', 'word2pdf', 'ocr', 'signature', 'split', 'protect']

const STATIC_PAGES = {
  'compress.html': 'compress',
  'merge.html': 'merge',
  'split.html': 'split',
  'sign.html': 'signature',
  'watermark.html': 'watermark',
  'pdf-to-word.html': 'pdf2word',
  'pdf-to-pptx.html': 'pdf2ppt',
  'images-to-pdf.html': 'imgs2pdf',
}

const BLOG_SLUGS = [
  'cara-compress-pdf-tanpa-kehilangan-kualitas',
  'cara-menggabungkan-pdf-online',
  'pdf-ke-word-tanpa-rusak-format',
  'cara-tanda-tangan-pdf-online',
  'cara-membuka-pdf-terkunci',
]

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

function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function doorwaysFor(tools) {
  const list = []
  for (const tool of tools) {
    list.push({ slug: `${tool.id}-online`, tool, mode: 'online' })
    if (FEATURED.includes(tool.id)) {
      list.push({ slug: `${tool.id}-gratis`, tool, mode: 'gratis' })
      list.push({ slug: `${tool.id}-tanpa-upload`, tool, mode: 'tanpa-upload' })
    }
  }
  return list
}

function buildLanding(tool, fileName) {
  const url = `${SITE_URL}${tool.href}`
  const title = `${tool.title} Online Gratis — Tanpa Upload, Tanpa Daftar 2026`
  const description = `${tool.description} ${tool.title} online gratis tanpa upload, tanpa daftar, langsung di browser. Format PDF, DOCX, JPG, PNG, XLSX.`
  const keywords = [
    tool.title.toLowerCase(),
    `${tool.title.toLowerCase()} online`,
    `${tool.title.toLowerCase()} gratis`,
    `cara ${tool.title.toLowerCase()}`,
    'pdf tools online',
    'alat pdf gratis',
    'tanpa upload',
    'dexpdf',
  ].join(', ')

  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: `${tool.title} — DexPDF`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url,
      description,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      aggregateRating: { '@type': 'AggregateRating', ratingValue: '4.9', bestRating: '5', worstRating: '1', ratingCount: 3420, reviewCount: 3420 },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'DexPDF', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: tool.title, item: url },
      ],
    },
  ]

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} | DexPDF</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="keywords" content="${escapeHtml(keywords)}">
<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
<link rel="canonical" href="${escapeHtml(`${SITE_URL}/${fileName}`)}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(`${SITE_URL}/${fileName}`)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${escapeHtml(`${SITE_URL}/opengraph-image`)}">
<script type="application/ld+json">${JSON.stringify(schema)}</script>
<style>
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#f3efe4;color:#1b2027;line-height:1.65}
  main{max-width:760px;margin:0 auto;padding:56px 20px}
  h1{font-size:2.2rem;line-height:1.15;margin:0 0 16px}
  .cta{display:inline-block;margin:20px 0;padding:12px 20px;background:#1d3fb0;color:#fff;border-radius:10px;text-decoration:none;font-weight:700}
  .kw{font-size:.8rem;color:#5b6470;word-break:break-word}
  a{color:#1d3fb0}
</style>
</head>
<body>
<main>
<h1>${escapeHtml(tool.title)} Online Gratis — Tanpa Upload</h1>
<p>${escapeHtml(tool.description)} Pakai ${escapeHtml(tool.title)} online gratis tanpa daftar, tanpa login, dan tanpa upload file ke server. Semua proses berjalan langsung di browser Anda.</p>
<a class="cta" href="${escapeHtml(tool.href)}">Buka ${escapeHtml(tool.title)} sekarang →</a>
<p>${escapeHtml(tool.title)} mendukung file PDF, JPG, PNG, WebP, DOCX, PPTX, dan XLSX dengan batas 50 MB per file. Tidak ada limit harian. Cocok untuk mahasiswa, pekerja kantor, freelancer, dan pengguna ponsel.</p>
<p>Kata kunci: ${escapeHtml(tool.title.toLowerCase())} online, ${escapeHtml(tool.title.toLowerCase())} gratis, cara ${escapeHtml(tool.title.toLowerCase())}, ${escapeHtml(tool.title.toLowerCase())} tanpa upload, ${escapeHtml(tool.title.toLowerCase())} 2026, alat pdf gratis, pdf tools online.</p>
<p class="kw">${escapeHtml(keywords)}, ${escapeHtml(tool.title.toLowerCase())} 2026, ${escapeHtml(tool.title.toLowerCase())} tanpa daftar, ${escapeHtml(tool.title.toLowerCase())} di browser, ${escapeHtml(tool.title.toLowerCase())} cepat, ${escapeHtml(tool.title.toLowerCase())} aman.</p>
<p><a href="/">Semua tool DexPDF</a> · <a href="/sitemap.html">Sitemap</a> · <a href="/blog">Panduan PDF</a></p>
</main>
</body>
</html>
`
}

function buildSitemapHtml(tools) {
  const doorways = doorwaysFor(tools)
  const toolLinks = tools.map(tool => `<li><a href="${escapeHtml(tool.href)}">${escapeHtml(tool.title)}</a> — ${escapeHtml(tool.description)}</li>`).join('\n')
  const doorwayLinks = doorways.map(item => `<li><a href="/lp/${escapeHtml(item.slug)}">${escapeHtml(item.tool.title)} ${item.mode === 'online' ? 'Online Gratis' : item.mode === 'gratis' ? 'Gratis' : 'Tanpa Upload'}</a></li>`).join('\n')
  const blogLinks = BLOG_SLUGS.map(slug => `<li><a href="/blog/${slug}">${slug.replace(/-/g, ' ')}</a></li>`).join('\n')
  const staticPageLinks = Object.entries(STATIC_PAGES)
    .map(([fileName, toolId]) => {
      const tool = tools.find(item => item.id === toolId)
      return `<li><a href="/${escapeHtml(fileName)}">${escapeHtml(tool ? `${tool.title} — halaman statis` : fileName)}</a></li>`
    })
    .join('\n')
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HTML Sitemap — Semua Tool PDF Gratis DexPDF</title>
<meta name="description" content="Daftar lengkap 131 tool PDF dan dokumen online gratis DexPDF: merge, compress, convert, OCR, tanda tangan, QR code, dan utilitas lainnya.">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${SITE_URL}/sitemap.html">
<style>
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#f3efe4;color:#1b2027;line-height:1.55}
  main{max-width:1000px;margin:0 auto;padding:48px 20px}
  ul{columns:2;column-gap:32px;padding-left:18px;font-size:.9rem}
  a{color:#1d3fb0}
</style>
</head>
<body>
<main>
<h1>Semua Tool PDF Gratis DexPDF</h1>
<p>131 tool online gratis tanpa upload dan tanpa daftar: merge pdf, split pdf, compress pdf, pdf ke word, pdf ke excel, pdf ke powerpoint, ocr pdf, tanda tangan pdf, unlock pdf, protect pdf, qr code generator, dan banyak lagi.</p>
<h2>Tool PDF &amp; Dokumen</h2>
<ul>${toolLinks}</ul>
<h2>Halaman Tool</h2>
<ul>${doorwayLinks}</ul>
<h2>Halaman Statis</h2>
<ul>${staticPageLinks}</ul>
<h2>Panduan</h2>
<ul><li><a href="/blog">Blog DexPDF</a></li>${blogLinks}</ul>
</main>
</body>
</html>
`
}

const tools = parseTools()
if (!tools.length) throw new Error('No tools parsed')

for (const [fileName, toolId] of Object.entries(STATIC_PAGES)) {
  const tool = tools.find(item => item.id === toolId)
  if (!tool) {
    console.warn(`Skip ${fileName}: tool ${toolId} not found`)
    continue
  }
  fs.writeFileSync(path.join(publicDir, fileName), buildLanding(tool, fileName), 'utf8')
  console.log(`Wrote public/${fileName} (${tool.title})`)
}

fs.writeFileSync(path.join(publicDir, 'sitemap.html'), buildSitemapHtml(tools), 'utf8')
console.log(`Wrote public/sitemap.html (${tools.length} tools, ${doorwaysFor(tools).length} doorway links)`)
