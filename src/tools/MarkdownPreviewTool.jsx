import React, { useMemo, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Eye, Code, Download, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

const SAMPLE_MD = `# Welcome to DexPDF Markdown Editor

## Features
- **Bold** and *Italic* text
- Lists and [Links](https://dexpdf.com)
- \`Code snippets\`
- > Blockquotes

1. Ordered lists
2. Are supported too!

---
Start typing to see the magic happen.`

function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
}

// Only allow safe link/image targets in the generated HTML.
function isSafeUrl(rawUrl) {
    const url = rawUrl.trim()
    if (!url || /\s/.test(url)) return false
    if (/^(https?:|mailto:|#|\/|\.\/|\.\.\/)/i.test(url)) return true
    // Relative paths (no scheme) are fine; anything with a scheme other than
    // the allow-list above (javascript:, data:, vbscript:, ...) is blocked.
    return !/^[a-z][a-z0-9+.-]*:/i.test(url)
}

function renderInline(escaped) {
    const codeSpans = []
    let text = escaped.replace(/`([^`]+)`/g, (match, code) => {
        const token = `\u0000${codeSpans.length}\u0000`
        codeSpans.push(`<code class="bg-secondary text-primary rounded px-1 font-mono text-sm">${code}</code>`)
        return token
    })

    text = text
        .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, src) => (
            isSafeUrl(src)
                ? `<img alt="${alt}" src="${src}" class="rounded-lg shadow-md max-w-full my-4" />`
                : alt
        ))
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, label, href) => (
            isSafeUrl(href)
                ? `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline">${label}</a>`
                : label
        ))
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/__([^_]+)__/g, '<strong>$1</strong>')
        .replace(/~~([^~]+)~~/g, '<del>$1</del>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/(?<!\w)_([^_]+)_(?!\w)/g, '<em>$1</em>')

    return text.replace(/\u0000(\d+)\u0000/g, (match, idx) => codeSpans[Number(idx)] || match)
}

// Line-based parser. The source is HTML-escaped first, so no raw HTML from the
// document can ever reach the preview (no script/event-handler injection).
function parseMarkdown(md) {
    const lines = escapeHtml(md).split('\n')
    const html = []
    let i = 0

    const flushParagraph = (buffer) => {
        if (buffer.length) {
            html.push(`<p class="my-3 leading-relaxed">${buffer.map(renderInline).join('<br />')}</p>`)
            buffer.length = 0
        }
    }

    while (i < lines.length) {
        const line = lines[i]

        // Fenced code block
        if (/^```/.test(line)) {
            const codeLines = []
            i += 1
            while (i < lines.length && !/^```/.test(lines[i])) {
                codeLines.push(lines[i])
                i += 1
            }
            i += 1 // closing fence (or EOF)
            html.push(`<pre class="bg-slate-900 text-green-400 rounded-xl p-4 overflow-x-auto font-mono text-sm my-4">${codeLines.join('\n')}</pre>`)
            continue
        }

        const heading = line.match(/^(#{1,6})\s+(.*)$/)
        if (heading) {
            const level = heading[1].length
            const sizes = ['text-3xl mb-4 border-b pb-2', 'text-2xl mb-3 mt-6', 'text-xl mb-2 mt-4', 'text-lg mb-2 mt-4', 'text-base mb-2 mt-4', 'text-sm mb-2 mt-4']
            html.push(`<h${level} class="font-bold ${sizes[level - 1]}">${renderInline(heading[2])}</h${level}>`)
            i += 1
            continue
        }

        if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
            html.push('<hr class="border-border my-6" />')
            i += 1
            continue
        }

        if (/^&gt;\s?/.test(line)) {
            const quoteLines = []
            while (i < lines.length && /^&gt;\s?/.test(lines[i])) {
                quoteLines.push(lines[i].replace(/^&gt;\s?/, ''))
                i += 1
            }
            html.push(`<blockquote class="border-l-4 border-primary pl-4 italic bg-secondary/60 p-3 my-4">${quoteLines.map(renderInline).join('<br />')}</blockquote>`)
            continue
        }

        if (/^\s*[-*+]\s+/.test(line)) {
            const items = []
            while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
                items.push(`<li class="ml-5 list-disc my-1">${renderInline(lines[i].replace(/^\s*[-*+]\s+/, ''))}</li>`)
                i += 1
            }
            html.push(`<ul class="my-3">${items.join('')}</ul>`)
            continue
        }

        if (/^\s*\d+\.\s+/.test(line)) {
            const items = []
            while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
                items.push(`<li class="ml-5 list-decimal my-1">${renderInline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`)
                i += 1
            }
            html.push(`<ol class="my-3">${items.join('')}</ol>`)
            continue
        }

        if (line.trim() === '') {
            i += 1
            continue
        }

        const paragraph = [line]
        i += 1
        while (
            i < lines.length
            && lines[i].trim() !== ''
            && !/^```/.test(lines[i])
            && !/^(#{1,6})\s+/.test(lines[i])
            && !/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])
            && !/^&gt;\s?/.test(lines[i])
            && !/^\s*[-*+]\s+/.test(lines[i])
            && !/^\s*\d+\.\s+/.test(lines[i])
        ) {
            paragraph.push(lines[i])
            i += 1
        }
        flushParagraph(paragraph)
    }

    return html.join('\n')
}

export default function MarkdownPreviewTool() {
    const [markdown, setMarkdown] = useState(SAMPLE_MD)
    const { copied, copy } = useCopied()

    const html = useMemo(() => parseMarkdown(markdown), [markdown])

    const downloadMd = () => {
        const blob = new Blob([markdown], { type: 'text/markdown' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'document.md'
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    return (
        <ToolLayout title="Markdown Editor" description="Live markdown editing and preview. Raw HTML in the source is shown as text for safety.">
            <div className="max-w-6xl mx-auto h-[700px] flex flex-col md:flex-row gap-6">
                {/* Editor */}
                <div className="flex-1 flex flex-col bg-card rounded-3xl shadow-lg border border-border overflow-hidden">
                    <div className="bg-secondary p-4 border-b border-border flex justify-between items-center">
                        <div className="flex items-center gap-2 font-bold text-foreground">
                            <Code className="w-4 h-4 text-primary" /> Editor
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setMarkdown('')} className="text-xs font-bold text-muted-foreground hover:text-destructive">Clear</button>
                            <button onClick={() => setMarkdown(SAMPLE_MD)} className="text-xs font-bold text-primary hover:text-primary">Sample</button>
                        </div>
                    </div>
                    <textarea
                        value={markdown}
                        onChange={e => setMarkdown(e.target.value)}
                        className="flex-1 w-full p-6 outline-none resize-none font-mono text-sm leading-relaxed"
                        placeholder="# Start typing..."
                        spellCheck={false}
                    />
                </div>

                {/* Preview */}
                <div className="flex-1 flex flex-col bg-card rounded-3xl shadow-lg border border-border overflow-hidden">
                    <div className="bg-secondary p-4 border-b border-border flex justify-between items-center">
                        <div className="flex items-center gap-2 font-bold text-foreground">
                            <Eye className="w-4 h-4 text-green-600" /> Preview
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => copy(markdown)} aria-label={copied ? 'Markdown copied' : 'Copy markdown'} className="p-2 hover:bg-card rounded-lg text-muted-foreground">
                                {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                            </button>
                            <button onClick={downloadMd} aria-label="Download markdown file" className="p-2 hover:bg-card rounded-lg text-primary">
                                <Download className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                    <div
                        className="flex-1 w-full p-6 overflow-y-auto prose prose-slate dark:prose-invert max-w-none [&_p]:my-3"
                        dangerouslySetInnerHTML={{ __html: html }}
                    />
                </div>
            </div>
        </ToolLayout>
    )
}
