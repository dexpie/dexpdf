import React, { useState, useEffect, useRef } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Play, Square } from 'lucide-react'

const BAR_HEIGHTS = [45, 85, 60, 100, 70]

// Split long text into sentence-sized chunks: Chrome silently stops long
// single utterances after ~15 seconds, queued chunks keep speaking.
function chunkText(text) {
    const sentences = String(text).match(/[^.!?\n]+[.!?]+["')\]]*\s*|[^.!?\n]+$/g) || []
    const chunks = []
    let current = ''
    for (const part of sentences) {
        const piece = part.trim()
        if (!piece) continue
        if (current && (current + ' ' + piece).length > 180) {
            chunks.push(current)
            current = piece
        } else {
            current = current ? `${current} ${piece}` : piece
        }
    }
    if (current) chunks.push(current)
    // Hard-split any remaining overlong sentence.
    return chunks.flatMap(chunk => {
        if (chunk.length <= 240) return [chunk]
        const pieces = []
        for (let i = 0; i < chunk.length; i += 240) pieces.push(chunk.slice(i, i + 240))
        return pieces
    })
}

export default function TextToSpeechTool() {
    const [text, setText] = useState('Welcome to DexPDF, the ultimate tool collection.')
    const [voices, setVoices] = useState([])
    const [selectedVoice, setSelectedVoice] = useState(null)
    const [rate, setRate] = useState(1)
    const [pitch, setPitch] = useState(1)
    const [isSpeaking, setIsSpeaking] = useState(false)
    const mountedRef = useRef(true)

    useEffect(() => {
        mountedRef.current = true
        const loadVoices = () => {
            if (!mountedRef.current) return
            const v = window.speechSynthesis.getVoices()
            setVoices(v)
            if (v.length > 0) {
                // Prefer English or first available; keep any existing choice
                const preferred = v.find(voice => voice.lang.includes('en')) || v[0]
                setSelectedVoice(prev => prev || preferred.name)
            }
        }

        loadVoices()
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices)

        return () => {
            mountedRef.current = false
            window.speechSynthesis.removeEventListener('voiceschanged', loadVoices)
            window.speechSynthesis.cancel()
        }
    }, [])

    const speak = () => {
        const chunks = chunkText(text)
        if (!chunks.length) return
        window.speechSynthesis.cancel()
        const voice = voices.find(v => v.name === selectedVoice)
        setIsSpeaking(true)

        chunks.forEach((chunk, index) => {
            const utterance = new SpeechSynthesisUtterance(chunk)
            if (voice) utterance.voice = voice
            utterance.rate = rate
            utterance.pitch = pitch
            const isLast = index === chunks.length - 1
            if (isLast) {
                utterance.onend = () => { if (mountedRef.current) setIsSpeaking(false) }
                utterance.onerror = () => { if (mountedRef.current) setIsSpeaking(false) }
            }
            window.speechSynthesis.speak(utterance)
        })
    }

    const stop = () => {
        window.speechSynthesis.cancel()
        setIsSpeaking(false)
    }

    return (
        <ToolLayout title="Text to Speech" description="Convert text into spoken words.">
            <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-8">
                {/* Controls */}
                <div className="w-full md:w-80 space-y-6">
                    <div className="bg-card p-6 rounded-3xl shadow-lg border border-border space-y-6">
                        <div>
                            <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">Voice</label>
                            <select
                                value={selectedVoice || ''}
                                onChange={e => setSelectedVoice(e.target.value)}
                                className="w-full p-2 bg-secondary border border-border rounded-lg text-sm font-bold truncate"
                            >
                                {voices.map(v => (
                                    <option key={v.name} value={v.name}>
                                        {v.name} ({v.lang})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="text-xs font-bold text-muted-foreground uppercase mb-2 flex justify-between">
                                <span>Speed</span>
                                <span>{rate}x</span>
                            </label>
                            <input
                                type="range" min="0.5" max="2" step="0.1"
                                value={rate}
                                onChange={e => setRate(parseFloat(e.target.value))}
                                className="w-full accent-primary"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-muted-foreground uppercase mb-2 flex justify-between">
                                <span>Pitch</span>
                                <span>{pitch}</span>
                            </label>
                            <input
                                type="range" min="0.5" max="2" step="0.1"
                                value={pitch}
                                onChange={e => setPitch(parseFloat(e.target.value))}
                                className="w-full accent-primary"
                            />
                        </div>

                        <div className="flex gap-2">
                            <button
                                onClick={speak}
                                disabled={isSpeaking || !text.trim()}
                                className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 disabled:opacity-50 flex justify-center items-center gap-2"
                            >
                                <Play className="w-4 h-4" /> Speak
                            </button>
                            <button
                                onClick={stop}
                                disabled={!isSpeaking}
                                aria-label="Stop speaking"
                                className="px-4 py-3 bg-destructive/10 text-destructive rounded-xl font-bold hover:bg-destructive/20 disabled:opacity-50"
                            >
                                <Square className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Text Area */}
                <div className="flex-1 flex flex-col relative group">
                    <div className="absolute inset-0 bg-primary/5 rounded-3xl transform rotate-1 group-hover:rotate-2 transition-transform"></div>
                    <textarea
                        value={text}
                        onChange={e => setText(e.target.value)}
                        placeholder="Type something to say..."
                        className="w-full h-80 relative bg-card p-8 rounded-3xl shadow-xl border border-border resize-none outline-none text-xl leading-relaxed text-foreground"
                    />
                    {isSpeaking && (
                        <div className="absolute bottom-6 right-6 flex gap-1 items-end h-8" aria-hidden="true">
                            {BAR_HEIGHTS.map((height, i) => (
                                <div key={i} className="w-1 bg-primary animate-pulse" style={{ height: `${height}%`, animationDuration: `${0.35 + (i % 3) * 0.15}s` }}></div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </ToolLayout>
    )
}
