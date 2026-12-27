import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { ArrowRight } from 'lucide-react'
import { primeFactorize, isPrimeBigInt } from '../utils/primeFactor'

const MAX_INPUT = (2n ** 64n) - 1n

export default function PrimeFactorTool() {
    const [num, setNum] = useState('')
    const [result, setResult] = useState(null)
    const [error, setError] = useState('')

    const calculate = () => {
        const cleaned = num.trim().replace(/[_\s]/g, '')
        if (!cleaned) {
            setError('Enter a positive whole number.')
            setResult(null)
            return
        }
        if (!/^\d+$/.test(cleaned)) {
            setError('Only whole numbers are supported (no decimals or signs).')
            setResult(null)
            return
        }
        let n
        try {
            n = BigInt(cleaned)
        } catch {
            setError('Could not read that number.')
            setResult(null)
            return
        }
        if (n < 1n) {
            setError('Enter a positive whole number (1 or greater).')
            setResult(null)
            return
        }
        if (n > MAX_INPUT) {
            setError('That number is larger than 2^64 − 1, which is the maximum this tool supports.')
            setResult(null)
            return
        }

        const factors = primeFactorize(n)
        // Group repeated factors for display, e.g. 2 × 2 × 3 -> 2² × 3.
        const grouped = []
        for (const f of factors) {
            const last = grouped[grouped.length - 1]
            if (last && last.value === f) last.count += 1
            else grouped.push({ value: f, count: 1 })
        }

        setError('')
        setResult({
            n,
            isOne: n === 1n,
            isPrime: isPrimeBigInt(n),
            grouped,
        })
    }

    return (
        <ToolLayout title="Prime Factorization" description="Break numbers down into primes. Handles integers up to 2^64 − 1.">
            <div className="max-w-2xl mx-auto space-y-8">
                <div className="bg-card p-8 rounded-[2rem] shadow-xl border border-border">
                    <div className="flex gap-4">
                        <input
                            type="text"
                            inputMode="numeric"
                            value={num}
                            onChange={e => { setNum(e.target.value); setError('') }}
                            onKeyDown={e => { if (e.key === 'Enter') calculate() }}
                            placeholder="Enter an integer..."
                            aria-label="Integer to factorize"
                            className="flex-1 min-w-0 text-2xl font-black p-4 bg-secondary rounded-xl outline-none focus:ring-2 ring-primary"
                        />
                        <button onClick={calculate} aria-label="Factorize" className="bg-primary text-primary-foreground p-4 rounded-xl hover:opacity-90 transition-opacity shrink-0">
                            <ArrowRight className="w-8 h-8" />
                        </button>
                    </div>
                    {error && (
                        <p role="alert" className="mt-4 text-sm font-bold text-destructive bg-destructive/10 rounded-xl px-4 py-3">{error}</p>
                    )}
                </div>

                {result && (
                    <div className={`p-8 rounded-[2rem] shadow-lg border-2 text-center transition-all break-words ${result.isPrime ? 'bg-emerald-500/10 border-emerald-500/40 dark:border-emerald-500/30' : 'bg-card border-border'}`}>
                        <div className="mb-4">
                            {result.isOne ? (
                                <div className="inline-block px-4 py-2 bg-secondary text-muted-foreground rounded-lg font-bold">1 IS NEITHER PRIME NOR COMPOSITE</div>
                            ) : result.isPrime ? (
                                <div className="inline-block px-4 py-2 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 rounded-lg font-bold">PRIME NUMBER</div>
                            ) : (
                                <div className="inline-block px-4 py-2 bg-secondary text-muted-foreground rounded-lg font-bold">COMPOSITE NUMBER</div>
                            )}
                        </div>

                        {result.isOne ? (
                            <p className="text-muted-foreground font-bold">1 has no prime factors — it is the empty product.</p>
                        ) : (
                            <>
                                <div className="text-muted-foreground font-bold mb-2">Prime Factors</div>
                                <div className="flex flex-wrap justify-center items-baseline gap-x-2 gap-y-1">
                                    {result.grouped.map((g, i) => (
                                        <React.Fragment key={i}>
                                            <span className="text-4xl font-black text-foreground">
                                                {g.value.toString()}
                                                {g.count > 1 && <sup className="text-2xl text-primary">{g.count}</sup>}
                                            </span>
                                            {i < result.grouped.length - 1 && <span className="text-2xl text-muted-foreground font-bold">×</span>}
                                        </React.Fragment>
                                    ))}
                                </div>
                                <p className="mt-4 font-mono text-sm text-muted-foreground break-all">
                                    = {result.grouped.map(g => g.count > 1 ? `${g.value}^${g.count}` : `${g.value}`).join(' × ')}
                                </p>
                            </>
                        )}
                    </div>
                )}
            </div>
        </ToolLayout>
    )
}
