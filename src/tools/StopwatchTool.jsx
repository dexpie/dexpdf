import React, { useState, useEffect, useRef, useCallback } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Play, Pause, RefreshCw, Flag } from 'lucide-react'

export default function StopwatchTool() {
    const [time, setTime] = useState(0)
    const [running, setRunning] = useState(false)
    const [laps, setLaps] = useState([])
    // Elapsed time is derived from timestamps, not accumulated ticks, so the
    // stopwatch stays accurate even when interval timers are throttled.
    const startStampRef = useRef(null)
    const accumulatedRef = useRef(0)

    useEffect(() => {
        if (!running) return undefined
        startStampRef.current = Date.now()
        const id = setInterval(() => {
            setTime(accumulatedRef.current + (Date.now() - startStampRef.current))
        }, 31)
        return () => {
            accumulatedRef.current += Date.now() - startStampRef.current
            startStampRef.current = null
            clearInterval(id)
        }
    }, [running])

    const formatTime = (ms) => {
        const totalSeconds = Math.floor(ms / 1000)
        const hours = Math.floor(totalSeconds / 3600)
        const min = Math.floor((totalSeconds % 3600) / 60)
        const sec = totalSeconds % 60
        const centi = Math.floor((ms % 1000) / 10)
        const mm = String(min).padStart(2, '0')
        const core = `${hours > 0 ? `${hours}:` : ''}${mm}:${String(sec).padStart(2, '0')}.${String(centi).padStart(2, '0')}`
        return core
    }

    const currentElapsed = useCallback(() => (
        running && startStampRef.current
            ? accumulatedRef.current + (Date.now() - startStampRef.current)
            : accumulatedRef.current
    ), [running])

    const lap = () => {
        const elapsed = Math.round(currentElapsed())
        setLaps(prev => [...prev, elapsed])
    }

    const reset = () => {
        setRunning(false)
        accumulatedRef.current = 0
        startStampRef.current = null
        setTime(0)
        setLaps([])
    }

    const toggle = () => setRunning(prev => !prev)

    return (
        <ToolLayout title="Stopwatch" description="Track time with millisecond precision and laps.">
            <div className="max-w-2xl mx-auto space-y-8">

                <div className="bg-slate-900 text-white rounded-full h-80 w-80 mx-auto flex flex-col items-center justify-center shadow-2xl border-8 border-slate-800 relative">
                    <div className="text-5xl md:text-6xl font-black font-mono tracking-wider tabular-nums">
                        {formatTime(time)}
                    </div>
                    <div className="text-slate-400 font-bold uppercase mt-2 text-sm tracking-widest">
                        {running ? 'Running' : 'Stopped'}
                    </div>
                </div>

                <div className="flex justify-center gap-4">
                    <button
                        onClick={toggle}
                        aria-label={running ? 'Pause stopwatch' : 'Start stopwatch'}
                        className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg transition-transform hover:scale-110 active:scale-95 ${running ? 'bg-orange-500' : 'bg-green-500'
                            }`}
                    >
                        {running ? <Pause className="fill-current" /> : <Play className="fill-current ml-1" />}
                    </button>

                    {running && (
                        <button
                            onClick={lap}
                            aria-label="Record lap"
                            className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-lg transition-transform hover:scale-110 active:scale-95"
                        >
                            <Flag className="fill-current" />
                        </button>
                    )}

                    {!running && time > 0 && (
                        <button
                            onClick={reset}
                            aria-label="Reset stopwatch"
                            className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center text-foreground shadow-lg transition-transform hover:scale-110 active:scale-95"
                        >
                            <RefreshCw />
                        </button>
                    )}
                </div>

                {laps.length > 0 && (
                    <div className="bg-card rounded-3xl shadow-lg border border-border overflow-hidden">
                        <div className="bg-secondary p-4 font-bold text-muted-foreground flex justify-between uppercase text-xs px-6">
                            <span>Laps</span>
                            <span className="hidden sm:inline">Lap time</span>
                        </div>
                        <div className="max-h-60 overflow-auto">
                            {laps.slice().reverse().map((l, i) => {
                                const lapNumber = laps.length - i
                                const previous = laps[lapNumber - 2] ?? 0
                                return (
                                    <div key={lapNumber} className="flex justify-between p-4 px-6 border-b border-border last:border-0 font-mono font-bold text-foreground">
                                        <span className="text-muted-foreground">#{lapNumber}</span>
                                        <span className="text-muted-foreground text-sm">+{formatTime(l - previous)}</span>
                                        <span>{formatTime(l)}</span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

            </div>
        </ToolLayout>
    )
}
