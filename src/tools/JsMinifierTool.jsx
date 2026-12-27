import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { FileCode, ArrowRight, Check, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

const WORD_CHAR = /[A-Za-z0-9_$]/
const RESTRICTED_WORDS = new Set(['return', 'throw', 'break', 'continue'])

// Lite JS minifier that is string/comment/regex aware. It removes comments and
// collapses indentation, but keeps a separator wherever removing it could
// change meaning (adjacent identifiers, `+ +`, digit `.`, ASI newlines).
function minifyJsLite(source) {
    let out = ''
    let i = 0
    let pendingSpace = false
    let pendingNewline = false

    const lastChar = () => out[out.length - 1] || ''
    const trailingWord = () => {
        const match = out.match(/[A-Za-z_$][A-Za-z0-9_$]*$/)
        return match ? match[0] : ''
    }

    const separator = (nextChar) => {
        if (!out) return ''
        const prev = lastChar()
        if (pendingNewline) {
            if (RESTRICTED_WORDS.has(trailingWord())) return '\n'
            if (nextChar === '+' || nextChar === '-') {
                const pair = source.slice(i, i + 2)
                if (pair === '++' || pair === '--') return '\n'
            }
            if (WORD_CHAR.test(prev) || prev === ')' || prev === ']' || prev === '}' || prev === '"' || prev === "'" || prev === '`') {
                return '\n'
            }
        }
        if (!pendingSpace) return ''
        if (WORD_CHAR.test(prev) && WORD_CHAR.test(nextChar)) return ' '
        if (/[0-9]/.test(prev) && nextChar === '.') return ' '
        if (prev === '+' && nextChar === '+') return ' '
        if (prev === '-' && nextChar === '-') return ' '
        if (prev === '/' && (nextChar === '/' || nextChar === '*')) return ' '
        return ''
    }

    const flushSeparator = (nextChar) => {
        out += separator(nextChar)
        pendingSpace = false
        pendingNewline = false
    }

    const canStartRegex = () => {
        if (!out) return true
        const prev = lastChar()
        if ('(,=:[!&|?{;+-*%<>^~'.includes(prev)) return true
        if (WORD_CHAR.test(prev)) {
            return ['return', 'typeof', 'case', 'in', 'of', 'new', 'delete', 'void', 'instanceof'].includes(trailingWord())
        }
        return false
    }

    while (i < source.length) {
        const ch = source[i]

        // Whitespace run
        if (/\s/.test(ch)) {
            if (ch === '\n' || ch === '\r') pendingNewline = true
            pendingSpace = true
            i += 1
            continue
        }

        // Line comment
        if (ch === '/' && source[i + 1] === '/') {
            while (i < source.length && source[i] !== '\n') i += 1
            pendingSpace = true
            continue
        }

        // Block comment
        if (ch === '/' && source[i + 1] === '*') {
            const end = source.indexOf('*/', i + 2)
            const comment = source.slice(i, end === -1 ? source.length : end + 2)
            if (comment.includes('\n')) pendingNewline = true
            pendingSpace = true
            i = end === -1 ? source.length : end + 2
            continue
        }

        flushSeparator(ch)

        // Quoted string / template literal: copy verbatim.
        if (ch === '"' || ch === "'" || ch === '`') {
            const quote = ch
            out += ch
            i += 1
            let templateExprDepth = 0
            while (i < source.length) {
                const c = source[i]
                out += c
                i += 1
                if (c === '\\') {
                    if (i < source.length) { out += source[i]; i += 1 }
                    continue
                }
                if (quote === '`' && c === '$' && source[i] === '{') {
                    out += '{'
                    i += 1
                    templateExprDepth += 1
                    continue
                }
                if (quote === '`' && templateExprDepth > 0) {
                    if (c === '{') templateExprDepth += 1
                    else if (c === '}') templateExprDepth -= 1
                    continue
                }
                if (c === quote) break
                if (quote !== '`' && c === '\n') break
            }
            continue
        }

        // Regex literal (heuristic based on previous significant token)
        if (ch === '/' && canStartRegex()) {
            out += ch
            i += 1
            let inClass = false
            while (i < source.length) {
                const c = source[i]
                out += c
                i += 1
                if (c === '\\') {
                    if (i < source.length) { out += source[i]; i += 1 }
                    continue
                }
                if (c === '[') inClass = true
                else if (c === ']') inClass = false
                else if (c === '/' && !inClass) break
                else if (c === '\n') break
            }
            while (i < source.length && /[a-z]/i.test(source[i])) {
                out += source[i]
                i += 1
            }
            continue
        }

        out += ch
        i += 1
    }

    return out.trim()
}

export default function JsMinifierTool() {
    const [input, setInput] = useState('')
    const [output, setOutput] = useState('')
    const { copied, copy } = useCopied()

    const minify = () => {
        if (!input.trim()) {
            setOutput('')
            return
        }
        setOutput(minifyJsLite(input))
    }

    const inputBytes = new TextEncoder().encode(input).length
    const outputBytes = new TextEncoder().encode(output).length
    const savings = inputBytes > 0 && output
        ? Math.max(0, Math.round((1 - outputBytes / inputBytes) * 100))
        : 0

    return (
        <ToolLayout title="JS Minifier (Lite)" description="Basic JavaScript compression. String- and comment-aware, keeps code valid.">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 md:h-[600px]">
                {/* Input */}
                <div className="flex flex-col bg-card rounded-3xl shadow-lg border border-border p-6 min-h-[320px]">
                    <label className="text-sm font-bold text-muted-foreground uppercase mb-4 flex items-center gap-2">
                        <FileCode className="w-4 h-4" /> Input JavaScript
                    </label>
                    <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder={`function hello() {
    // Say hello
    console.log("https://example.com/a // not a comment");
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
                        placeholder="Minified code will appear here…"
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
                            aria-label="Minify JavaScript"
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
            <p className="max-w-6xl mx-auto mt-4 text-xs text-muted-foreground">
                Lite minifier: removes comments and extra indentation only. It does not rename variables like Terser/esbuild.
            </p>
        </ToolLayout>
    )
}
