import React, { useEffect, useRef, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Zap } from 'lucide-react'

export default function ReactionTesterTool() {
    const [state, setState] = useState('waiting') // waiting, ready, active, result, early
    const [startTime, setStartTime] = useState(0)
    const [result, setResult] = useState(0)
    const [best, setBest] = useState(null)
    const [attempts, setAttempts] = useState([])
    const timerRef = useRef(null)

    useEffect(() => () => {
        if (timerRef.current) clearTimeout(timerRef.current)
    }, [])

    const start = () => {
        if (timerRef.current) clearTimeout(timerRef.current)
        setState('ready')
        const delay = Math.random() * 2000 + 1000 // 1-3 seconds
        timerRef.current = setTimeout(() => {
            setState('active')
            setStartTime(Date.now())
        }, delay)
    }

    const handlePress = () => {
        if (state === 'waiting' || state === 'result' || state === 'early') {
            start()
        } else if (state === 'ready') {
            if (timerRef.current) clearTimeout(timerRef.current)
            setState('early')
        } else if (state === 'active') {
            const reaction = Date.now() - startTime
            setResult(reaction)
            setState('result')
            setAttempts(prev => [...prev, reaction])
            setBest(prev => (prev === null || reaction < prev ? reaction : prev))
        }
    }

    const handleKeyDown = (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault()
            handlePress()
        }
    }

    const average = attempts.length
        ? Math.round(attempts.reduce((sum, n) => sum + n, 0) / attempts.length)
        : null

    return (
        <ToolLayout title="Reaction Time" description="Test your visual reflexes. Click (or press Space) when it turns green.">
            <div className="max-w-4xl mx-auto flex flex-col gap-6">
                <div
                    role="button"
                    tabIndex={0}
                    aria-label="Reaction test area. Press space or click to start, then click as soon as it turns green."
                    onPointerDown={handlePress}
                    onKeyDown={handleKeyDown}
                    className={`w-full h-[420px] rounded-3xl shadow-xl flex flex-col items-center justify-center cursor-pointer transition-colors select-none outline-none focus-visible:ring-4 focus-visible:ring-ring ${state === 'waiting' || state === 'result' ? 'bg-slate-800 hover:bg-slate-700 text-white' :
                            state === 'ready' ? 'bg-red-500 text-white' :
                                state === 'active' ? 'bg-green-500 text-white' :
                                    state === 'early' ? 'bg-orange-500 text-white' : 'bg-slate-800'
                        }`}
                >
                    {state === 'waiting' && <><Zap className="w-16 h-16 mb-4 animate-pulse" /> <div className="text-3xl font-black uppercase text-center px-4">Click or Press Space to Start</div></>}

                    {state === 'ready' && <div className="text-3xl font-black uppercase text-center px-4">Wait for Green...</div>}

                    {state === 'active' && <div className="text-6xl font-black uppercase tracking-widest">CLICK!</div>}

                    {state === 'result' && (
                        <>
                            <div className="text-8xl font-black mb-4 tabular-nums">{result} <span className="text-4xl">ms</span></div>
                            <div className="text-xl font-bold opacity-80 uppercase">Click to Try Again</div>
                        </>
                    )}

                    {state === 'early' && (
                        <>
                            <div className="text-3xl font-black uppercase mb-2">Too Soon!</div>
                            <div className="text-lg font-bold opacity-80 uppercase">Click to Retry</div>
                        </>
                    )}
                </div>

                {(best !== null || attempts.length > 0) && (
                    <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="bg-card border border-border rounded-2xl p-4">
                            <div className="text-xs font-bold text-muted-foreground uppercase mb-1">Best</div>
                            <div className="text-2xl font-black text-foreground tabular-nums">{best} ms</div>
                        </div>
                        <div className="bg-card border border-border rounded-2xl p-4">
                            <div className="text-xs font-bold text-muted-foreground uppercase mb-1">Average</div>
                            <div className="text-2xl font-black text-foreground tabular-nums">{average} ms</div>
                        </div>
                        <div className="bg-card border border-border rounded-2xl p-4">
                            <div className="text-xs font-bold text-muted-foreground uppercase mb-1">Attempts</div>
                            <div className="text-2xl font-black text-foreground tabular-nums">{attempts.length}</div>
                        </div>
                    </div>
                )}
            </div>
        </ToolLayout>
    )
}
