import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, KeyRound, RefreshCw, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

const clampInt = (value, fallback, min, max) => {
    const n = Number(value)
    if (!Number.isFinite(n)) return fallback
    return Math.min(max, Math.max(min, Math.floor(n)))
}

// Cryptographically secure random string (rejection sampling, no modulo bias).
function generateRandom(len, characters) {
    const size = characters.length
    const threshold = Math.floor(256 / size) * size
    let result = ''
    while (result.length < len) {
        const bytes = new Uint8Array(len - result.length)
        crypto.getRandomValues(bytes)
        for (const byte of bytes) {
            if (byte < threshold && result.length < len) {
                result += characters[byte % size]
            }
        }
    }
    return result
}

export default function TokenGeneratorTool() {
    const [count, setCount] = useState(1)
    const [type, setType] = useState('uuid') // uuid, hex, base64, numeric
    const [length, setLength] = useState(32) // for hex/base64/numeric
    const [tokens, setTokens] = useState([])
    const { copied, copy } = useCopied()

    const generate = () => {
        const safeCount = clampInt(count, 1, 1, 100)
        const safeLength = clampInt(length, 32, 1, 512)
        const res = []
        for (let i = 0; i < safeCount; i++) {
            if (type === 'uuid') res.push(crypto.randomUUID())
            else if (type === 'hex') res.push(generateRandom(safeLength, '0123456789abcdef'))
            else if (type === 'base64') res.push(generateRandom(safeLength, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'))
            else if (type === 'numeric') res.push(generateRandom(safeLength, '0123456789'))
        }
        setTokens(res)
    }

    return (
        <ToolLayout title="Token Generator" description="Create UUIDs, API Keys, and random tokens.">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">

                {/* Controls */}
                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-col gap-6">
                    <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                        <KeyRound className="w-5 h-5 text-primary" /> Settings
                    </h3>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Type</label>
                        <select
                            value={type} onChange={e => setType(e.target.value)}
                            className="w-full p-3 bg-secondary rounded-xl font-bold text-foreground outline-none"
                        >
                            <option value="uuid">UUID v4</option>
                            <option value="hex">Hex (0-9, a-f)</option>
                            <option value="base64">Base64 alphabet (A-Z, a-z, 0-9, +/)</option>
                            <option value="numeric">Numeric (0-9)</option>
                        </select>
                    </div>

                    {type !== 'uuid' && (
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-muted-foreground uppercase">Length (1–512)</label>
                            <input
                                type="number" min="1" max="512" value={length} onChange={e => setLength(e.target.value === '' ? '' : Number(e.target.value))}
                                className="w-full p-3 bg-secondary rounded-xl font-bold"
                            />
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Quantity (1–100)</label>
                        <input
                            type="number" value={count} onChange={e => setCount(e.target.value === '' ? '' : Number(e.target.value))} min="1" max="100"
                            className="w-full p-3 bg-secondary rounded-xl font-bold"
                        />
                    </div>

                    <button
                        onClick={generate}
                        className="mt-auto w-full py-4 bg-primary text-primary-foreground rounded-xl font-bold shadow-lg hover:opacity-90 active:scale-95 transition-all flex justify-center items-center gap-2"
                    >
                        <RefreshCw className="w-5 h-5" /> Generate
                    </button>
                    <p className="text-xs text-muted-foreground text-center">Generated locally with your browser&apos;s cryptographic random source.</p>
                </div>

                {/* Output */}
                <div className="md:col-span-2 bg-slate-900 rounded-3xl shadow-xl flex flex-col overflow-hidden relative min-h-[400px]">
                    <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
                        <div className="text-muted-foreground font-bold">Generated Tokens{tokens.length ? ` (${tokens.length})` : ''}</div>
                        <button
                            onClick={() => copy(tokens.join('\n'))}
                            disabled={tokens.length === 0}
                            aria-label={copied ? 'Copied' : 'Copy all tokens'}
                            className="text-muted-foreground hover:text-white disabled:opacity-40 flex items-center gap-1.5 text-xs font-bold"
                        >
                            {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy all'}
                        </button>
                    </div>
                    <div className="flex-1 p-6 overflow-y-auto">
                        {tokens.map((t, i) => (
                            <button
                                key={i}
                                onClick={() => copy(t)}
                                title="Click to copy this token"
                                className="block w-full text-left mb-2 font-mono text-sm text-green-400 border-b border-slate-800 pb-2 last:border-0 break-all hover:text-green-300"
                            >
                                {t}
                            </button>
                        ))}
                        {tokens.length === 0 && (
                            <div className="text-muted-foreground text-center mt-20 italic">Press generate to start</div>
                        )}
                    </div>
                </div>

            </div>
        </ToolLayout>
    )
}
