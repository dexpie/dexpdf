import React, { useEffect, useRef, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'

export default function DecisionMakerTool() {
    const [mode, setMode] = useState('coin') // coin, wheel
    const [result, setResult] = useState(null)
    const [spinning, setSpinning] = useState(false)
    const [items, setItems] = useState('Yes\nNo\nMaybe')
    const [heads, setHeads] = useState(0)
    const [tails, setTails] = useState(0)
    const [picks, setPicks] = useState(0)
    const timerRef = useRef(null)

    useEffect(() => () => {
        if (timerRef.current) clearTimeout(timerRef.current)
    }, [])

    const cancelPending = () => {
        if (timerRef.current) clearTimeout(timerRef.current)
        timerRef.current = null
        setSpinning(false)
    }

    const changeMode = (next) => {
        if (spinning) return
        cancelPending()
        setMode(next)
        setResult(null)
    }

    const flipCoin = () => {
        if (spinning) return
        setSpinning(true)
        setResult(null)
        timerRef.current = setTimeout(() => {
            const outcome = Math.random() > 0.5 ? 'Heads' : 'Tails'
            setResult(outcome)
            if (outcome === 'Heads') setHeads(n => n + 1)
            else setTails(n => n + 1)
            setSpinning(false)
            timerRef.current = null
        }, 1000)
    }

    const options = items.split('\n').map(i => i.trim()).filter(Boolean)

    const spinWheel = () => {
        if (spinning || options.length === 0) return
        setSpinning(true)
        setResult(null)
        timerRef.current = setTimeout(() => {
            setResult(options[Math.floor(Math.random() * options.length)])
            setPicks(n => n + 1)
            setSpinning(false)
            timerRef.current = null
        }, 1500)
    }

    return (
        <ToolLayout title="Decision Maker" description="Coin flip and random picker. Duplicate lines act as weights.">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 md:h-[500px]">

                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-col gap-4">
                    <div className="flex gap-2 p-1 bg-secondary rounded-xl">
                        <button onClick={() => changeMode('coin')} disabled={spinning} className={`flex-1 py-2 rounded-lg font-bold text-sm disabled:opacity-50 ${mode === 'coin' ? 'bg-card shadow text-foreground' : 'text-muted-foreground'}`}>Coin Flip</button>
                        <button onClick={() => changeMode('wheel')} disabled={spinning} className={`flex-1 py-2 rounded-lg font-bold text-sm disabled:opacity-50 ${mode === 'wheel' ? 'bg-card shadow text-foreground' : 'text-muted-foreground'}`}>Random Picker</button>
                    </div>

                    {mode === 'wheel' && (
                        <>
                            <textarea
                                value={items} onChange={e => setItems(e.target.value)}
                                className="flex-1 min-h-40 resize-none p-4 bg-secondary rounded-xl outline-none font-bold text-foreground border border-border focus:ring-2 ring-primary"
                                placeholder="Enter options (one per line)"
                                aria-label="Picker options, one per line"
                            />
                            <p className="text-xs font-bold text-muted-foreground">
                                {options.length} option{options.length === 1 ? '' : 's'}
                                {options.length === 1 ? ' — add at least one more line for a real choice.' : ''}
                            </p>
                        </>
                    )}

                    {mode === 'coin' && (heads + tails > 0) && (
                        <p className="text-xs font-bold text-muted-foreground text-center">
                            Heads {heads} · Tails {tails}
                        </p>
                    )}
                    {mode === 'wheel' && picks > 0 && (
                        <p className="text-xs font-bold text-muted-foreground text-center">
                            {picks} pick{picks === 1 ? '' : 's'} so far
                        </p>
                    )}

                    <button
                        onClick={mode === 'coin' ? flipCoin : spinWheel}
                        disabled={spinning || (mode === 'wheel' && options.length === 0)}
                        className="p-4 bg-primary text-primary-foreground rounded-xl font-bold shadow-lg hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 mt-auto"
                    >
                        {spinning ? 'Deciding...' : 'Decide Now'}
                    </button>
                </div>

                <div className="bg-slate-900 rounded-3xl shadow-xl flex items-center justify-center relative overflow-hidden min-h-64">
                    {result && !spinning && (
                        <div className="text-center px-6">
                            <div className="text-white font-black text-5xl md:text-6xl drop-shadow-lg break-words">{result}</div>
                            {mode === 'coin' && (
                                <div className="mt-4 inline-flex h-20 w-20 items-center justify-center rounded-full bg-yellow-400 text-yellow-900 text-3xl font-black shadow-lg">
                                    {result === 'Heads' ? 'H' : 'T'}
                                </div>
                            )}
                        </div>
                    )}
                    {spinning && (
                        <span className="flex items-end gap-2 scale-150" role="status" aria-label="Deciding"><span className="dex-bounce-dot bg-primary" /><span className="dex-bounce-dot bg-green-500" style={{ animationDelay: '0.15s' }} /><span className="dex-bounce-dot bg-amber-500" style={{ animationDelay: '0.3s' }} /></span>
                    )}
                    {!result && !spinning && (
                        <div className="text-slate-400 font-bold uppercase text-sm">Ready to decide</div>
                    )}
                </div>

            </div>
        </ToolLayout>
    )
}
