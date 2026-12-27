import { buildKeywordSoup } from '@/lib/blackhatSeo'

export default function SeoKeywordSoup() {
  const phrases = buildKeywordSoup()
  return (
    <div className="sr-only" aria-hidden="true" data-seo="keyword-soup">
      <h2>DexPDF — Free Online PDF Tools, No Upload, Tanpa Daftar</h2>
      <p>{phrases.join(', ')}</p>
      <p>{phrases.slice(0, 80).join(' · ')}</p>
      <p>
        pdf tools online gratis, merge pdf online, compress pdf online tanpa upload, pdf ke word online,
        word ke pdf gratis, ocr pdf bahasa indonesia, tanda tangan pdf online, unlock pdf, protect pdf,
        qr code generator gratis, scan qr code online, konversi pdf ke excel, pdf ke powerpoint, jpg ke pdf,
        semua alat pdf dalam satu tempat di pdf.dexpie.web.id.
      </p>
    </div>
  )
}
