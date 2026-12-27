import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const publicDir = path.join(root, 'public')
const SITE_URL = (process.env.SITE_URL || 'https://pdf.dexpie.web.id').replace(/\/$/, '')

const seoPages = JSON.parse(fs.readFileSync(path.join(root, 'src/config/seoPages.json'), 'utf8'))
const BLOG_SLUGS = seoPages.blogSlugs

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

function buildSitemapHtml(tools) {
  const toolLinks = tools
    .map(tool => `<li><a href="${escapeHtml(tool.href)}">${escapeHtml(tool.title)}</a> — ${escapeHtml(tool.description)}</li>`)
    .join('\n')
  const blogLinks = BLOG_SLUGS.map(slug => `<li><a href="/blog/${slug}">${slug.replace(/-/g, ' ')}</a></li>`).join('\n')
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HTML Sitemap — Semua Tool PDF Gratis DexPDF</title>
<meta name="description" content="Daftar lengkap ${tools.length} tool PDF dan dokumen online gratis DexPDF: merge, compress, convert, OCR, tanda tangan, QR code, dan utilitas lainnya.">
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
<p>${tools.length} tool online gratis tanpa upload dan tanpa daftar: merge pdf, split pdf, compress pdf, pdf ke word, pdf ke excel, pdf ke powerpoint, ocr pdf, tanda tangan pdf, unlock pdf, protect pdf, qr code generator, dan banyak lagi.</p>
<h2>Tool PDF &amp; Dokumen</h2>
<ul>${toolLinks}</ul>
<h2>Panduan</h2>
<ul><li><a href="/blog">Blog DexPDF</a></li>${blogLinks}</ul>
</main>
</body>
</html>
`
}

const tools = parseTools()
if (!tools.length) throw new Error('No tools parsed')

fs.writeFileSync(path.join(publicDir, 'sitemap.html'), buildSitemapHtml(tools), 'utf8')
console.log(`Wrote public/sitemap.html (${tools.length} tools, ${BLOG_SLUGS.length} blog posts)`)
