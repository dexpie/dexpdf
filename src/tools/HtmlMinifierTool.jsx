import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { FileCode, ArrowRight, Check, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

const RAW_TEXT_TAGS = new Set(['pre', 'textarea', 'script', 'style'])

// HTML lite minifier: drops comments, collapses whitespace in text and inside
// tags, but keeps quoted attribute values and the contents of
// <pre>/<textarea>/<script>/<style> verbatim.
function minifyHtmlLite(source) {
    let out = ''
    let i = 0

    const readTag = (start) => {
        let j = start + 1
        let quote = ''
        while (j < source.length) {
            const c = source[j]
            if (quote) {
                if (c === quote) quote = ''
            } else if (c === '"' || c === "'") {
                quote = c
            } else if (c === '>') {
                return { raw: source.slice(start, j + 1), end: j + 1 }
            }
            j += 1
        }
        return { raw: source.slice(start), end: source.length }
    }

    const minifyTag = (raw) => {
        // Collapse whitespace outside quotes, drop space around '=' and before '>'.
        let result = ''
        let quote = ''
        let pendingSpace = false
        for (let k = 0; k < raw.length; k += 1) {
            const c = raw[k]
            if (quote) {
                result += c
                if (c === quote) quote = ''
                continue
            }
            if (c === '"' || c === "'") {
                if (pendingSpace && result && !result.endsWith('=') && !result.endsWith('<')) result += ' '
                pendingSpace = false
                quote = c
                result += c
                continue
            }
            if (/\s/.test(c)) {
                pendingSpace = true
                continue
            }
            if (c === '=') {
                pendingSpace = false
                result += c
                continue
            }
            if (pendingSpace && result && !result.endsWith('=') && !result.endsWith('<')) result += ' '
            pendingSpace = false
            result += c
        }
        return result.replace(/\s+\/>$/, '/>').replace(/\s+>$/, '>')
    }

    while (i < source.length) {
        if (source.startsWith('<!--', i)) {
            const end = source.indexOf('-->', i + 4)
            const comment = source.slice(i, end === -1 ? source.length : end + 3)
            if (comment.startsWith('<!--[if')) out += comment // conditional comment for old IE: keep
            i = end === -1 ? source.length : end + 3
            continue
        }

        if (source[i] === '<') {
            const { raw, end } = readTag(i)
            const nameMatch = raw.match(/^<\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/)
            const tagName = nameMatch ? nameMatch[1].toLowerCase() : ''
            const isClosing = /^<\//.test(raw)
            const isSelfClosing = /\/>\s*$/.test(raw)
            out += minifyTag(raw)
            i = end

            if (tagName && RAW_TEXT_TAGS.has(tagName) && !isClosing && !isSelfClosing) {
                const closeRe = new RegExp(`</${tagName}\\s*>`, 'i')
                const rest = source.slice(i)
                const closeMatch = rest.match(closeRe)
                if (closeMatch) {
                    out += rest.slice(0, closeMatch.index)
                    out += minifyTag(closeMatch[0])
                    i += closeMatch.index + closeMatch[0].length
                } else {
                    out += rest
                    i = source.length
                }
            }
            continue
        }

        // Text node
        const nextTag = source.indexOf('<', i)
        const textEnd = nextTag === -1 ? source.length : nextTag
        const text = source.slice(i, textEnd).replace(/\s+/g, ' ')
        out += text
        i = textEnd
    }

    return out.trim()
}

export default function HtmlMinifierTool() {
    const [input, setInput] = useState('')
    const [output, setOutput] = useState('')
    const { copied, copy } = useCopied()

    const minify = () => {
        setOutput(input.trim() ? minifyHtmlLite(input) : '')
    }

    const inputBytes = new TextEncoder().encode(input).length
    const outputBytes = new TextEncoder().encode(output).length
    const savings = inputBytes > 0 && output
        ? Math.max(0, Math.round((1 - outputBytes / inputBytes) * 100))
        : 0

    return (
        <ToolLayout title="HTML Minifier" description="Compress HTML code by removing whitespace and comments.">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 md:h-[600px]">
                {/* Input */}
                <div className="flex flex-col bg-card rounded-3xl shadow-lg border border-border p-6 min-h-[320px]">
                    <label className="text-sm font-bold text-muted-foreground uppercase mb-4 flex items-center gap-2">
                        <FileCode className="w-4 h-4" /> Input HTML
                    </label>
                    <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder={'<div class="foo">\n    <span>  Hello  </span>\n    <!-- Comment -->\n</div>'}
                        className="flex-1 w-full bg-secondary border border-border rounded-xl p-4 font-mono text-sm resize-none outline-none focus:ring-2 ring-primary"
                    />
                </div>

                {/* Output */}
                <div className="flex flex-col bg-slate-900 rounded-3xl shadow-lg border border-slate-800 p-6 relative min-h-[320px]">
                    <div className="flex justify-between items-center mb-4">
                        <label className="text-sm font-bold text-muted-foreground uppercase flex items-center gap-2 text-slate-300">
                            <FileCode className="w-4 h-4" /> Minified Output
                        </label>
                        <button
                            onClick={() => copy(output)}
                            disabled={!output}
                            aria-label={copied ? 'Copied' : 'Copy minified output'}
                            className="text-muted-foreground hover:text-white disabled:opacity-40"
                        >
                            {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                        </button>
                    </div>
                    <textarea
                        value={output}
                        readOnly
                        placeholder="Minified HTML will appear here…"
                        className="flex-1 w-full bg-transparent text-green-400 font-mono text-sm resize-none outline-none"
                    />
                    {output && (
                        <p className="mt-3 text-xs font-bold text-slate-400">
                            {outputBytes.toLocaleString()} bytes · {savings}% smaller
                        </p>
                    )}

                    <div className="absolute top-1/2 -left-3 transform -translate-y-1/2 md:block hidden">
                        <button
                            onClick={minify}
                            aria-label="Minify HTML"
                            className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-primary-foreground shadow-lg hover:scale-110 transition-transform"
                        >
                            <ArrowRight className="w-6 h-6" />
                        </button>
                    </div>
                    <div className="md:hidden mt-4">
                        <button
                            onClick={minify}
                            className="w-full py-3 bg-primary rounded-xl text-primary-foreground font-bold"
                        >
                            Minify
                        </button>
                    </div>
                </div>
            </div>
        </ToolLayout>
    )
}
