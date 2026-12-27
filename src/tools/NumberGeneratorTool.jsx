import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Dices, RefreshCw, Copy, List, AlertTriangle } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

export default function NumberGeneratorTool() {
    const [min, setMin] = useState(1)
    const [max, setMax] = useState(100)
    const [count, setCount] = useState(1)
    const [allowDuplicates, setAllowDuplicates] = useState(true)
    const [result, setResult] = useState([])
    const [error, setError] = useState('')
    const { copied, copy } = useCopied()

    const randomInRange = (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo

    const generate = () => {
        setError('')
        const lo = Number(min)
        const hi = Number(max)
        const qty = Number(count)
        if (!Number.isInteger(lo) || !Number.isInteger(hi) || !Number.isInteger(qty)) {
            setError('Min, Max, and Quantity must be whole numbers.')
            return
        }
        if (qty < 1 || qty > 1000) {
            setError('Quantity must be between 1 and 1000.')
            return
        }
        if (lo > hi) {
            setError(`Min (${lo}) must be less than or equal to Max (${hi}).`)
            return
        }
        const rangeSize = hi - lo + 1
        if (!allowDuplicates && qty > rangeSize) {
            setError(`Range too small for ${qty} unique numbers — the range ${lo}–${hi} only has ${rangeSize} values.`)
            return
        }

        const nums = []
        if (allowDuplicates) {
            for (let i = 0; i < qty; i++) nums.push(randomInRange(lo, hi))
        } else {
            // Sample with a Set instead of materializing the whole range,
            // so huge ranges (e.g. 1 to 1,000,000,000) stay instant.
            const seen = new Set()
            while (nums.length < qty) {
                const candidate = randomInRange(lo, hi)
                if (!seen.has(candidate)) {
                    seen.add(candidate)
                    nums.push(candidate)
                }
            }
        }
        setResult(nums)
    }

    return (
        <ToolLayout title="Number Generator" description="Generate random numbers or sequences.">
            {error && (
                <div role="alert" className="mx-auto mb-6 flex max-w-4xl items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                    <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
                </div>
            )}
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">

                {/* Controls */}
                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-col gap-6">
                    <div className="flex items-center gap-3 text-foreground font-bold text-lg mb-2">
                        <div className="p-2 bg-primary/10 text-primary rounded-lg"><Dices className="w-6 h-6" /></div>
                        Settings
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-muted-foreground uppercase">Min</label>
                            <input type="number" value={min} onChange={e => setMin(e.target.value === '' ? '' : Number(e.target.value))} className="w-full p-3 bg-secondary rounded-xl font-bold" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-muted-foreground uppercase">Max</label>
                            <input type="number" value={max} onChange={e => setMax(e.target.value === '' ? '' : Number(e.target.value))} className="w-full p-3 bg-secondary rounded-xl font-bold" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Quantity (1–1000)</label>
                        <input type="number" min="1" max="1000" value={count} onChange={e => setCount(e.target.value === '' ? '' : Number(e.target.value))} className="w-full p-3 bg-secondary rounded-xl font-bold" />
                    </div>

                    <label className="flex items-center gap-2 font-bold text-muted-foreground cursor-pointer">
                        <input type="checkbox" checked={allowDuplicates} onChange={e => setAllowDuplicates(e.target.checked)} className="w-5 h-5 accent-primary rounded" />
                        Allow Duplicates
                    </label>

                    <button
                        onClick={generate}
                        className="mt-auto w-full py-4 bg-primary text-primary-foreground rounded-xl font-bold shadow-lg hover:opacity-90 active:scale-95 transition-all flex justify-center items-center gap-2"
                    >
                        <RefreshCw className="w-5 h-5" /> Generate
                    </button>
                </div>

                {/* Results */}
                <div className="md:col-span-2 bg-slate-900 rounded-3xl shadow-xl flex flex-col overflow-hidden relative min-h-[400px]">
                    <div className="bg-slate-800 p-4 flex justify-between items-center">
                        <div className="text-muted-foreground font-bold flex items-center gap-2">
                            <List className="w-4 h-4" /> Result ({result.length})
                        </div>
                        <button
                            onClick={() => copy(result.join(', '))}
                            disabled={result.length === 0}
                            aria-label={copied ? 'Copied' : 'Copy results'}
                            className="text-muted-foreground hover:text-white disabled:opacity-40 flex items-center gap-1.5 text-xs font-bold"
                        >
                            {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>

                    <div className="p-6 flex-1 overflow-y-auto content-start">
                        {result.length > 0 ? (
                            <div className="flex flex-wrap gap-3">
                                {result.map((n, i) => (
                                    <div key={i} className="px-4 py-2 bg-slate-800 text-green-400 font-mono text-xl font-bold rounded-xl border border-slate-700">
                                        {n}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="h-full flex flex-col justify-center items-center text-muted-foreground">
                                <Dices className="w-16 h-16 mb-4 opacity-20" />
                                <p>Ready to roll</p>
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </ToolLayout>
    )
}
