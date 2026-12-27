import React, { useState, useEffect, useRef, useCallback } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { RefreshCw } from 'lucide-react'

const SENTENCES = [
    "The quick brown fox jumps over the lazy dog.",
    "Pack my box with five dozen liquor jugs.",
    "How vexingly quick daft zebras jump.",
    "Sphinx of black quartz, judge my vow.",
    "Two driven jocks help fax my big quiz."
]

export default function TypingSpeedTestTool() {
    const [text, setText] = useState('')
    const [input, setInput] = useState('')
    const [startTime, setStartTime] = useState(null)
    const [elapsedMs, setElapsedMs] = useState(0)
    const [wpm, setWpm] = useState(0)
    const [accuracy, setAccuracy] = useState(100)
    const [completed, setCompleted] = useState(false)
    const inputRef = useRef(null)

    const reset = useCallback(() => {
        setText(SENTENCES[Math.floor(Math.random() * SENTENCES.length)])
        setInput('')
        setStartTime(null)
        setElapsedMs(0)
        setWpm(0)
        setAccuracy(100)
        setCompleted(false)
        setTimeout(() => inputRef.current?.focus(), 100)
    }, [])

    useEffect(() => {
        reset()
    }, [reset])

    useEffect(() => {
        if (!startTime || completed) return undefined
        const id = setInterval(() => setElapsedMs(Date.now() - startTime), 250)
        return () => clearInterval(id)
    }, [startTime, completed])

    const handleChange = (e) => {
        const val = e.target.value
        const startedAt = startTime ?? (val.length > 0 ? Date.now() : null)
        if (!startTime && startedAt) {
            setStartTime(startedAt)
            setElapsedMs(0)
        }
        setInput(val)

        if (val.length > 0 && text.length > 0) {
            let correct = 0
            const compared = Math.min(val.length, text.length)
            for (let i = 0; i < compared; i++) {
                if (val[i] === text[i]) correct += 1
            }
            setAccuracy(Math.round((correct / val.length) * 100))
        } else {
            setAccuracy(100)
        }

        if (val === text && text.length > 0) {
            const finishMs = startedAt ? Date.now() - startedAt : 0
            setElapsedMs(finishMs)
            setCompleted(true)
            const minutes = finishMs / 60000
            const wordCount = text.split(' ').length
            setWpm(minutes > 0 ? Math.round(wordCount / minutes) : 0)
        }
    }

    const seconds = (elapsedMs / 1000).toFixed(1)

    return (
        <ToolLayout title="Typing Speed Test" description="Check your typing speed (WPM).">
            <div className="max-w-3xl mx-auto space-y-8">

                <div className="bg-card p-8 rounded-3xl shadow-lg border border-border text-center relative overflow-hidden">
                    {completed && <div className="absolute inset-0 bg-green-500/10 pointer-events-none" />}

                    <div className="text-2xl font-serif text-muted-foreground mb-6 leading-relaxed select-none">
                        {text.split('').map((char, i) => {
                            let color = 'text-muted-foreground'
                            if (i < input.length) {
                                color = input[i] === char ? 'text-green-500 font-bold' : 'text-red-500 font-bold bg-red-500/10'
                            }
                            return <span key={i} className={color}>{char}</span>
                        })}
                    </div>

                    <input
                        ref={inputRef}
                        value={input} onChange={handleChange}
                        disabled={completed}
                        autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                        className="w-full p-4 text-center text-xl font-bold bg-secondary rounded-xl outline-none focus:ring-2 ring-primary"
                        placeholder="Start typing..."
                    />
                    {completed && (
                        <p className="mt-4 font-bold text-green-600">Finished! Press the reset button for a new sentence.</p>
                    )}
                </div>

                <div className="flex flex-wrap justify-center items-center gap-10">
                    <div className="text-center">
                        <div className="text-sm font-bold text-muted-foreground uppercase">WPM</div>
                        <div className="text-6xl font-black text-foreground">{wpm}</div>
                    </div>
                    <div className="text-center">
                        <div className="text-sm font-bold text-muted-foreground uppercase">Accuracy</div>
                        <div className="text-4xl font-black text-foreground">{accuracy}%</div>
                    </div>
                    <div className="text-center">
                        <div className="text-sm font-bold text-muted-foreground uppercase">Time</div>
                        <div className="text-4xl font-black text-foreground tabular-nums">{seconds}s</div>
                    </div>

                    <button onClick={reset} aria-label="New sentence" className="p-4 bg-secondary rounded-full hover:text-foreground text-muted-foreground transition-colors">
                        <RefreshCw className="w-6 h-6" />
                    </button>
                </div>

            </div>
        </ToolLayout>
    )
}
