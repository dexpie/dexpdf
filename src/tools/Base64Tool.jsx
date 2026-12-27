import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { AlertTriangle, ArrowDownUp, Check, Copy, Trash2 } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

function encodeBase64(text) {
    const bytes = new TextEncoder().encode(text)
    let binary = ''
    const chunkSize = 8192
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
    }
    return btoa(binary)
}

function decodeBase64(base64) {
    const cleaned = base64.replace(/\s/g, '')
    const binary = atob(cleaned)
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0))
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

export default function Base64Tool() {
    const [input, setInput] = useState('')
    const [output, setOutput] = useState('')
    const [error, setError] = useState('')
    const [mode, setMode] = useState('encode') // encode | decode
    const { copied, copy, resetCopied } = useCopied()

    const process = (val, currentMode) => {
        setInput(val)
        resetCopied()
        if (!val) {
            setOutput('')
            setError('')
            return
        }
        try {
            setOutput(currentMode === 'encode' ? encodeBase64(val) : decodeBase64(val))
            setError('')
        } catch {
            setOutput('')
            setError(currentMode === 'encode'
                ? 'Could not encode this text.'
                : 'Invalid Base64 input. Check the characters and padding (==) and try again.')
        }
    }

    const toggleMode = () => {
        const newMode = mode === 'encode' ? 'decode' : 'encode'
        setMode(newMode)
        process(output, newMode)
    }

    const clear = () => {
        setInput('')
        setOutput('')
        setError('')
        resetCopied()
    }

    return (
        <ToolLayout title="Base64 Converter" description="Encode and decode text to Base64 format. Unicode-safe.">
            <div className="max-w-4xl mx-auto">
                <div className="flex flex-col gap-4">
                    {/* Input */}
                    <div className="bg-card p-6 rounded-3xl shadow-sm border border-border">
                        <div className="flex justify-between mb-2">
                            <label className="text-sm font-bold text-muted-foreground uppercase">
                                {mode === 'encode' ? 'Text' : 'Base64'}
                            </label>
                            <button onClick={clear} aria-label="Clear input and output" className="text-muted-foreground hover:text-destructive">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                        <textarea
                            value={input}
                            onChange={e => process(e.target.value, mode)}
                            placeholder={mode === 'encode' ? "Type text to encode..." : "Paste Base64 to decode..."}
                            className="w-full h-32 resize-none bg-secondary border-none rounded-xl p-4 focus:ring-2 ring-primary outline-none font-mono text-sm"
                        />
                        {error && (
                            <p role="alert" className="mt-3 flex items-start gap-2 text-sm font-bold text-destructive bg-destructive/10 rounded-xl px-4 py-3">
                                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
                            </p>
                        )}
                    </div>

                    {/* Switcher */}
                    <div className="flex justify-center">
                        <button
                            onClick={toggleMode}
                            aria-label="Swap encode and decode"
                            className="bg-primary text-primary-foreground p-3 rounded-full hover:scale-110 transition-transform shadow-lg"
                        >
                            <ArrowDownUp className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Output */}
                    <div className="bg-slate-900 p-6 rounded-3xl shadow-lg border border-slate-800 relative">
                        <div className="flex justify-between mb-2">
                            <label className="text-sm font-bold text-muted-foreground uppercase">
                                {mode === 'encode' ? 'Base64' : 'Text'}
                            </label>
                            <button
                                onClick={() => copy(output)}
                                disabled={!output}
                                aria-label={copied ? 'Copied' : 'Copy output'}
                                className="text-muted-foreground hover:text-white disabled:opacity-40"
                            >
                                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                            </button>
                        </div>
                        <textarea
                            readOnly
                            value={output}
                            placeholder="Result will appear here..."
                            className="w-full h-32 resize-none bg-transparent text-green-400 border-none outline-none font-mono text-sm"
                        />
                    </div>
                </div>
            </div>
        </ToolLayout>
    )
}
