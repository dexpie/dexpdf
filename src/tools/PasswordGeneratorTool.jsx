import React, { useState, useEffect, useCallback } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Copy, Check, RefreshCw } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

const CHARSETS = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?',
}

// Cryptographically secure index in [0, max) via rejection sampling.
function secureIndex(max) {
    const limit = Math.floor(256 / max) * max
    const buffer = new Uint8Array(1)
    let byte = 0
    do {
        crypto.getRandomValues(buffer)
        byte = buffer[0]
    } while (byte >= limit)
    return byte % max
}

const pickChar = (chars) => chars[secureIndex(chars.length)]

function strengthFor(entropyBits) {
    if (entropyBits < 40) return { label: 'Very Weak', level: 1 }
    if (entropyBits < 60) return { label: 'Weak', level: 2 }
    if (entropyBits < 80) return { label: 'Medium', level: 3 }
    if (entropyBits < 100) return { label: 'Strong', level: 4 }
    return { label: 'Very Strong', level: 5 }
}

export default function PasswordGeneratorTool() {
    const [password, setPassword] = useState('')
    const [length, setLength] = useState(16)
    const [options, setOptions] = useState({
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true
    })
    const [entropy, setEntropy] = useState(0)
    const { copied, copy, resetCopied } = useCopied()

    const generate = useCallback(() => {
        const enabledSets = Object.entries(options)
            .filter(([, enabled]) => enabled)
            .map(([key]) => CHARSETS[key])
        if (enabledSets.length === 0) {
            setPassword('')
            setEntropy(0)
            return
        }

        const pool = enabledSets.join('')
        const safeLength = Math.min(256, Math.max(enabledSets.length, Math.floor(Number(length) || 16)))
        const chars = []
        // Guarantee at least one character from every enabled set.
        enabledSets.forEach(set => chars.push(pickChar(set)))
        while (chars.length < safeLength) chars.push(pickChar(pool))
        // Fisher-Yates shuffle with secure randomness.
        for (let i = chars.length - 1; i > 0; i -= 1) {
            const j = secureIndex(i + 1)
            ;[chars[i], chars[j]] = [chars[j], chars[i]]
        }

        setPassword(chars.join(''))
        setEntropy(Math.round(chars.length * Math.log2(pool.length)))
        resetCopied()
    }, [length, options, resetCopied])

    // Auto generate on change
    useEffect(() => {
        generate()
    }, [generate])

    const copyToClipboard = () => copy(password)
    const strength = strengthFor(entropy)
    const meterClass = strength.level <= 2
        ? 'bg-red-500'
        : strength.level === 3
            ? 'bg-yellow-500'
            : 'bg-green-500'
    const meterWidths = ['w-1/5', 'w-2/5', 'w-3/5', 'w-4/5', 'w-full']

    return (
        <ToolLayout title="Password Generator" description="Create strong, secure passwords instantly.">
            <div className="max-w-2xl mx-auto">
                {/* Display */}
                <div className="bg-slate-900 rounded-3xl p-8 mb-8 text-center shadow-2xl relative overflow-hidden group">
                    {/* Strength Meter background */}
                    <div className={`absolute bottom-0 left-0 h-1 transition-all duration-500 ${meterWidths[strength.level - 1]} ${meterClass}`} />

                    <div className="font-mono text-3xl md:text-5xl text-white break-all mb-4 font-bold tracking-wider">
                        {password || 'Select at least one character set'}
                    </div>

                    <p className="text-slate-400 text-sm font-bold mb-4" aria-live="polite">
                        {password ? `${strength.label} · ≈${entropy} bits of entropy` : 'Enable a character set below to generate a password.'}
                    </p>

                    <div className="flex justify-center gap-4">
                        <button onClick={generate} aria-label="Generate new password" className="p-3 bg-card/10 hover:bg-card/20 rounded-xl text-white transition-colors">
                            <RefreshCw className="w-6 h-6" />
                        </button>
                        <button type="button" onClick={copyToClipboard} disabled={!password} aria-live="polite" className="flex items-center gap-2 p-3 bg-primary hover:bg-primary/90 rounded-xl text-primary-foreground transition-colors shadow-lg shadow-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
                            {copied ? <Check className="w-6 h-6" /> : <Copy className="w-6 h-6" />} {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                </div>

                {/* Controls */}
                <div className="bg-card rounded-3xl p-8 shadow-lg border border-border">
                    <div className="mb-8">
                        <label className="flex justify-between font-bold text-foreground mb-2">
                            <span>Length</span>
                            <span className="text-primary">{length} characters</span>
                        </label>
                        <input
                            type="range"
                            min="6" max="64"
                            value={length}
                            onChange={e => setLength(parseInt(e.target.value))}
                            className="w-full accent-primary h-2 bg-secondary rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {Object.keys(options).map(key => (
                            <label key={key} className={`
                                flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all
                                ${options[key] ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-[hsl(var(--hairline)/0.4)] text-muted-foreground'}
                            `}>
                                <span className="capitalize font-bold">{key}</span>
                                <input
                                    type="checkbox"
                                    checked={options[key]}
                                    onChange={() => setOptions(p => ({ ...p, [key]: !p[key] }))}
                                    className="w-5 h-5 accent-primary"
                                />
                            </label>
                        ))}
                    </div>
                </div>
            </div>
        </ToolLayout>
    )
}
