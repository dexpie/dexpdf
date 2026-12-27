import React, { useState, useEffect, useRef } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Play, Pause, RefreshCw, Bell } from 'lucide-react'

const PRESETS = [1, 5, 10, 15, 25, 30, 60]

function playFinishBeep() {
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext
        if (!AudioContextClass) return
        const ctx = new AudioContextClass()
        ;[0, 0.35, 0.7].forEach((offset, i) => {
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            osc.type = 'sine'
            osc.frequency.value = i === 2 ? 1180 : 880
            gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset)
            gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + offset + 0.02)
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.28)
            osc.connect(gain).connect(ctx.destination)
            osc.start(ctx.currentTime + offset)
            osc.stop(ctx.currentTime + offset + 0.3)
        })
        setTimeout(() => ctx.close().catch(() => {}), 1500)
    } catch {
        // Audio unavailable (no user gesture / browser blocked) — visual indicator still shows.
    }
}

export default function CountdownTimerTool() {
    const [duration, setDuration] = useState(60) // in seconds
    const [timeLeft, setTimeLeft] = useState(60)
    const [running, setRunning] = useState(false)
    const [customMinutes, setCustomMinutes] = useState('')
    const [customSeconds, setCustomSeconds] = useState('')
    const finishedRef = useRef(false)

    useEffect(() => {
        if (!running) return undefined
        const id = setInterval(() => {
            setTimeLeft(t => Math.max(0, t - 1))
        }, 1000)
        return () => clearInterval(id)
    }, [running])

    useEffect(() => {
        if (running && timeLeft === 0 && !finishedRef.current) {
            finishedRef.current = true
            setRunning(false)
            playFinishBeep()
        }
    }, [running, timeLeft])

    const applyDuration = (seconds) => {
        const safe = Math.max(1, Math.min(359999, Math.floor(Number(seconds) || 0)))
        setDuration(safe)
        setTimeLeft(safe)
        setRunning(false)
        finishedRef.current = false
    }

    const start = () => {
        if (timeLeft === 0) {
            setTimeLeft(duration)
        }
        finishedRef.current = false
        setRunning(true)
    }

    const reset = () => {
        setRunning(false)
        setTimeLeft(duration)
        finishedRef.current = false
    }

    const applyCustom = () => {
        const total = (Number(customMinutes) || 0) * 60 + (Number(customSeconds) || 0)
        if (total > 0) applyDuration(total)
    }

    const format = (s) => {
        const safe = Math.max(0, s)
        const h = Math.floor(safe / 3600)
        const m = Math.floor((safe % 3600) / 60)
        const sec = safe % 60
        const mm = h > 0 ? String(m).padStart(2, '0') : String(m).padStart(2, '0')
        return h > 0
            ? `${h}:${mm}:${String(sec).padStart(2, '0')}`
            : `${mm}:${String(sec).padStart(2, '0')}`
    }

    return (
        <ToolLayout title="Countdown Timer" description="Focus on your tasks with a custom timer.">
            <div className="max-w-2xl mx-auto space-y-8 text-center">

                <div className={`transition-all duration-300 ${timeLeft === 0 ? 'scale-110' : ''}`}>
                    <div className={`font-black font-mono tabular-nums ${duration >= 3600 ? 'text-7xl md:text-8xl' : 'text-8xl md:text-9xl'} ${timeLeft < 10 && timeLeft > 0 ? 'text-destructive animate-pulse' : 'text-foreground'}`}>
                        {format(timeLeft)}
                    </div>
                </div>

                {!running && (
                    <>
                        <div className="flex flex-wrap justify-center gap-2">
                            {PRESETS.map(m => (
                                <button
                                    key={m}
                                    onClick={() => applyDuration(m * 60)}
                                    className={`px-4 py-2 rounded-full font-bold text-sm ${duration === m * 60 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:text-foreground'}`}
                                >
                                    {m}m
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-end justify-center gap-3 max-w-md mx-auto">
                            <label className="space-y-1 text-left">
                                <span className="text-xs font-bold text-muted-foreground uppercase">Minutes</span>
                                <input
                                    type="number" min="0" max="5999" inputMode="numeric" value={customMinutes}
                                    onChange={e => setCustomMinutes(e.target.value)}
                                    placeholder="0"
                                    className="w-28 p-3 bg-secondary border border-border rounded-xl font-bold outline-none focus:ring-2 ring-primary text-foreground"
                                />
                            </label>
                            <label className="space-y-1 text-left">
                                <span className="text-xs font-bold text-muted-foreground uppercase">Seconds</span>
                                <input
                                    type="number" min="0" max="59" inputMode="numeric" value={customSeconds}
                                    onChange={e => setCustomSeconds(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') applyCustom() }}
                                    placeholder="0"
                                    className="w-28 p-3 bg-secondary border border-border rounded-xl font-bold outline-none focus:ring-2 ring-primary text-foreground"
                                />
                            </label>
                            <button
                                onClick={applyCustom}
                                className="px-5 py-3 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90"
                            >
                                Set custom
                            </button>
                        </div>
                    </>
                )}

                <div className="flex justify-center gap-6">
                    {!running && (
                        <button onClick={start} aria-label={timeLeft === 0 ? 'Restart timer' : 'Start timer'} className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-white shadow-xl hover:scale-110 transition-transform">
                            <Play className="icon-xl fill-current ml-1" />
                        </button>
                    )}
                    {running && (
                        <button onClick={() => setRunning(false)} aria-label="Pause timer" className="w-20 h-20 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-xl hover:scale-110 transition-transform">
                            <Pause className="icon-xl fill-current" />
                        </button>
                    )}
                    <button onClick={reset} aria-label="Reset timer" className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center text-muted-foreground shadow-xl hover:scale-110 transition-transform">
                        <RefreshCw className="icon-xl" />
                    </button>
                </div>

                {timeLeft === 0 && !running && (
                    <div className="inline-flex items-center gap-2 text-destructive font-bold bg-destructive/10 px-6 py-2 rounded-full">
                        <Bell className="animate-swing" /> Time&apos;s Up!
                    </div>
                )}

            </div>
        </ToolLayout>
    )
}
