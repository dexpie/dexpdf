import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { FileCode, ArrowRight, Check, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

// CSS lite minifier: removes /* */ comments and collapses whitespace, while
// preserving quoted strings verbatim and keeping spaces that CSS requires
// (descendant selectors and calc() +/-).
function minifyCssLite(source) {
    const segments = []
    let buffer = ''
    let i = 0
    const flush = () => {
        if (buffer) segments.push({ text: buffer, isString: false })
        buffer = ''
    }
    while (i < source.length) {
        const ch = source[i]
        if (ch === '/' && source[i + 1] === '*') {
            const end = source.indexOf('*/', i + 2)
            buffer += ' '
            i = end === -1 ? source.length : end + 2
            continue
        }
        if (ch === '"' || ch === "'") {
            flush()
            let str = ch
            i += 1
            while (i < source.length) {
                const c = source[i]
                str += c
                i += 1
                if (c === '\\') {
                    if (i < source.length) { str += source[i]; i += 1 }
                    continue
                }
                if (c === ch) break
            }
            segments.push({ text: str, isString: true })
            continue
        }
        buffer += ch
        i += 1
    }
    flush()

    return segments.map(seg => {
        if (seg.isString) return seg.text
        return seg.text
            .replace(/\s+/g, ' ')
            .replace(/\s*\{\s*/g, '{')
            .replace(/\s*;\s*/g, ';')
            .replace(/\s*:\s*/g, ':')
            .replace(/\s*,\s*/g, ',')
            .replace(/\s*>\s*/g, '>')
            .replace(/\s*~\s*/g, '~')
            .replace(/\(\s+/g, '(')
            .replace(/\s+\)/g, ')')
            .replace(/;}/g, '}')
            .replace(/\s+!/g, '!')
    }).join('').trim()
}

export default function CssMinifierTool() {
    const [input, setInput] = useState('')
    const [output, setOutput] = useState('')
    const { copied, copy } = useCopied()

    const minify = () => {
        setOutput(input.trim() ? minifyCssLite(input) : '')
    }

    const inputBytes = new TextEncoder().encode(input).length
    const outputBytes = new TextEncoder().encode(output).length
    const savings = inputBytes > 0 && output
        ? Math.max(0, Math.round((1 - outputBytes / inputBytes) * 100))
        : 0

    return (
        <ToolLayout title="CSS Minifier" description="Compress CSS to reduce file size.">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 md:h-[600px]">
                {/* Input */}
                <div className="flex flex-col bg-card rounded-3xl shadow-lg border border-border p-6 min-h-[320px]">
                    <label className="text-sm font-bold text-muted-foreground uppercase mb-4 flex items-center gap-2">
                        <FileCode className="w-4 h-4" /> Input CSS
                    </label>
                    <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder={`.class {
    color: red;
    /* Comment */
    margin: 10px;
}`}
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
                        placeholder="Minified CSS will appear here…"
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
                            aria-label="Minify CSS"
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
