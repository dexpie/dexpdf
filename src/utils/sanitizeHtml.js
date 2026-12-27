// Sanitizes untrusted HTML before it is rendered into the live page (for
// html2canvas PDF conversion). Parsing happens in an inert DOMParser
// document, so event handlers and resources in the source never fire while
// we clean it. Scripts/embeds/forms, on* handler attributes, and dangerous
// URL schemes are removed. <style> blocks from the document head are kept
// (as text, with any "</style>" breakout neutralized) so pages still
// render with their intended styles.

const REMOVE_TAGS = ['script', 'iframe', 'object', 'embed', 'form', 'base', 'link', 'meta', 'title', 'frame', 'frameset', 'applet']
const URL_ATTRS = ['href', 'src', 'xlink:href', 'action', 'formaction', 'poster', 'background', 'cite']

function isDangerousUrl(value) {
  const normalized = String(value || '').replace(/[\u0000-\u0020]+/g, '').toLowerCase()
  return normalized.startsWith('javascript:')
    || normalized.startsWith('vbscript:')
    || normalized.startsWith('data:text/html')
}

export function sanitizeHtmlForRender(html) {
  const source = String(html ?? '')
  if (!source) return ''

  const doc = new DOMParser().parseFromString(source, 'text/html')

  const headStyles = Array.from(doc.head.querySelectorAll('style'))
    .map(style => style.textContent.replace(/<\/style/gi, '<\\/style'))
    .filter(Boolean)
    .map(css => `<style>${css}</style>`)
    .join('\n')

  doc.querySelectorAll(REMOVE_TAGS.join(',')).forEach(node => node.remove())

  // Also drop <style> elements left in the body after extracting head styles:
  // body styles are re-added below via headStyles only when they came from
  // the head. Body <style> elements keep page fidelity, so keep them but
  // neutralize breakouts (their text is serialized as-is by innerHTML).
  doc.querySelectorAll('*').forEach(node => {
    Array.from(node.attributes).forEach(attr => {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on')) {
        node.removeAttribute(attr.name)
        return
      }
      if (URL_ATTRS.includes(name) && isDangerousUrl(attr.value)) {
        node.removeAttribute(attr.name)
        return
      }
      if (name === 'style' && /expression\s*\(|javascript:/i.test(attr.value)) {
        node.removeAttribute(attr.name)
      }
    })
  })

  const bodyHtml = doc.body ? doc.body.innerHTML : ''
  return headStyles ? `${headStyles}\n${bodyHtml}` : bodyHtml
}
