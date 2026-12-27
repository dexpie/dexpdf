import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { AlertTriangle, Check, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

const ACCENTS = {
    blue: 'bg-blue-50 border-blue-100 dark:bg-blue-500/10 dark:border-blue-500/20',
    green: 'bg-green-50 border-green-100 dark:bg-green-500/10 dark:border-green-500/20',
}

const LABEL_COLORS = {
    blue: 'text-blue-700 dark:text-blue-300',
    green: 'text-green-700 dark:text-green-300',
}

export default function UrlEncoderTool() {
    const [input, setInput] = useState('')
    const [encoded, setEncoded] = useState('')
    const [decoded, setDecoded] = useState('')
    const [decodeError, setDecodeError] = useState('')

    const handleInput = (val) => {
        setInput(val)
        if (!val) {
            setEncoded('')
            setDecoded('')
            setDecodeError('')
            return
        }
        setEncoded(encodeURIComponent(val))
        try {
            setDecoded(decodeURIComponent(val))
            setDecodeError('')
        } catch {
            setDecoded('')
            setDecodeError('This text is not valid percent-encoding (for example a lone "%" or "%ZZ"), so it cannot be decoded.')
        }
    }

    return (
        <ToolLayout title="URL Encoder / Decoder" description="Safe URL formatting.">
            <div className="max-w-4xl mx-auto space-y-8">

                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border">
                    <label className="text-sm font-bold text-muted-foreground uppercase mb-2 block">Input String</label>
                    <textarea
                        value={input}
                        onChange={e => handleInput(e.target.value)}
                        placeholder="Paste URL or text here..."
                        className="w-full p-4 bg-secondary border border-border rounded-xl outline-none focus:ring-2 ring-primary font-mono text-sm h-32 resize-none"
                    />
                    {decodeError && (
                        <p role="alert" className="mt-3 flex items-start gap-2 text-sm font-bold text-destructive bg-destructive/10 rounded-xl px-4 py-3">
                            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {decodeError}
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <ResultBox label="Encoded" value={encoded} color="blue" />
                    <ResultBox label="Decoded" value={decoded} color="green" />
                </div>

            </div>
        </ToolLayout>
    )
}

function ResultBox({ label, value, color }) {
    const { copied, copy } = useCopied()
    return (
        <div className="bg-card rounded-3xl shadow-md border border-border overflow-hidden flex flex-col">
            <div className={`p-4 border-b flex justify-between items-center ${ACCENTS[color] || ACCENTS.blue}`}>
                <span className={`font-bold ${LABEL_COLORS[color] || LABEL_COLORS.blue}`}>{label}</span>
                <button
                    onClick={() => copy(value)}
                    disabled={!value}
                    aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()} text`}
                    className="text-muted-foreground hover:text-foreground disabled:opacity-40"
                >
                    {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                </button>
            </div>
            <textarea
                value={value}
                readOnly
                placeholder="—"
                className="flex-1 p-4 resize-none outline-none font-mono text-sm text-foreground bg-card h-40"
            />
        </div>
    )
}
