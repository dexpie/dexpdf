import React, { useMemo, useState, useEffect } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Clock, ArrowRight, Calendar, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

function relativeFromNow(date) {
    const diffMs = date.getTime() - Date.now()
    const absSeconds = Math.floor(Math.abs(diffMs) / 1000)
    const units = [
        ['year', 31557600],
        ['month', 2629800],
        ['week', 604800],
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
        ['second', 1],
    ]
    for (const [name, size] of units) {
        const value = Math.floor(absSeconds / size)
        if (value >= 1) {
            const label = `${value} ${name}${value === 1 ? '' : 's'}`
            return diffMs >= 0 ? `in ${label}` : `${label} ago`
        }
    }
    return 'just now'
}

function CopyIconButton({ text, label }) {
    const { copied, copy } = useCopied()
    return (
        <button
            onClick={() => copy(String(text))}
            disabled={!text && text !== 0}
            aria-label={copied ? `${label} copied` : `Copy ${label}`}
            className="text-muted-foreground hover:text-foreground disabled:opacity-40 shrink-0"
        >
            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
        </button>
    )
}

export default function UnixTimestampTool() {
    const [now, setNow] = useState(Math.floor(Date.now() / 1000))
    const [input, setInput] = useState('')
    const [reverseInput, setReverseInput] = useState('')
    const { copied, copy } = useCopied()

    useEffect(() => {
        const tick = () => setNow(Math.floor(Date.now() / 1000))
        tick()
        const interval = setInterval(tick, 1000)
        return () => clearInterval(interval)
    }, [])

    // Timestamp -> Date (live). Accepts seconds or milliseconds; the unit is
    // detected from magnitude and shown so the interpretation is never a guess.
    const fromTimestamp = useMemo(() => {
        const trimmed = input.trim()
        if (!trimmed) return null
        if (!/^-?\d+$/.test(trimmed)) return { error: 'Enter a whole number (seconds or milliseconds since 1970-01-01).' }
        const value = Number(trimmed)
        if (!Number.isFinite(value)) return { error: 'That timestamp is too large.' }
        const isMs = Math.abs(value) >= 1e11
        const date = new Date(isMs ? value : value * 1000)
        if (Number.isNaN(date.getTime())) return { error: 'That timestamp is outside the representable date range.' }
        return {
            date,
            isMs,
            seconds: Math.floor(date.getTime() / 1000),
            milliseconds: date.getTime(),
        }
    }, [input])

    // Date -> Timestamp (live). datetime-local has no timezone, so it is read
    // as local time (same as Date parsing) and both units are shown.
    const fromDate = useMemo(() => {
        if (!reverseInput) return null
        const date = new Date(reverseInput)
        if (Number.isNaN(date.getTime())) return { error: 'Pick a valid date and time.' }
        return {
            date,
            seconds: Math.floor(date.getTime() / 1000),
            milliseconds: date.getTime(),
        }
    }, [reverseInput])

    return (
        <ToolLayout title="Unix Timestamp Converter" description="Convert Epoch time to human dates.">
            <div className="max-w-4xl mx-auto space-y-8">
                {/* Current Time */}
                <div className="bg-slate-900 text-white p-8 rounded-3xl text-center shadow-lg relative overflow-hidden">
                    <div className="relative z-10">
                        <div className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Current Unix Timestamp</div>
                        <div className="text-6xl font-black font-mono tracking-tighter text-green-400 mb-4 tabular-nums">{now}</div>
                        <div className="flex gap-4 justify-center">
                            <button onClick={() => setNow(Math.floor(Date.now() / 1000))} className="px-4 py-2 bg-card/10 hover:bg-card/20 rounded-lg text-sm font-bold">Refresh</button>
                            <button onClick={() => copy(String(now))} aria-live="polite" className="px-4 py-2 bg-primary hover:bg-primary/90 rounded-lg text-sm font-bold flex items-center gap-2">
                                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied!' : 'Copy'}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Timestamp -> Date */}
                    <div className="bg-card p-6 rounded-3xl shadow-lg border border-border">
                        <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                            <Clock className="w-5 h-5 text-primary" /> Timestamp to Date
                        </h3>
                        <div className="flex gap-2 mb-1">
                            <input
                                value={input}
                                inputMode="numeric"
                                onChange={e => setInput(e.target.value)}
                                placeholder="1672531200 or 1672531200000"
                                aria-label="Unix timestamp"
                                className="flex-1 min-w-0 p-3 bg-secondary border border-border rounded-xl font-mono text-sm"
                            />
                            <span className="p-3 bg-secondary rounded-xl text-muted-foreground shrink-0" aria-hidden="true"><ArrowRight className="w-5 h-5" /></span>
                        </div>
                        <p className="text-xs text-muted-foreground font-bold mb-4">Seconds (&lt; 100 billion) or milliseconds — detected automatically.</p>

                        {fromTimestamp?.error && (
                            <p role="alert" className="p-4 bg-destructive/10 text-destructive rounded-xl font-bold text-sm">{fromTimestamp.error}</p>
                        )}
                        {fromTimestamp?.date && (
                            <div className="p-4 bg-secondary rounded-xl border border-border space-y-3">
                                <Row label="Local date" value={fromTimestamp.date.toString()} />
                                <Row label="UTC (ISO)" value={fromTimestamp.date.toISOString()} copyText={fromTimestamp.date.toISOString()} mono />
                                <Row label="Interpreted as" value={fromTimestamp.isMs ? 'milliseconds' : 'seconds'} />
                                <Row label="Relative" value={relativeFromNow(fromTimestamp.date)} />
                                <div className="flex items-center justify-between gap-3 pt-1">
                                    <span className="text-xs font-bold text-muted-foreground uppercase">Seconds · Milliseconds</span>
                                    <span className="flex items-center gap-2 font-mono text-sm font-bold text-foreground">
                                        {fromTimestamp.seconds} · {fromTimestamp.milliseconds}
                                        <CopyIconButton text={String(fromTimestamp.seconds)} label="seconds timestamp" />
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Date -> Timestamp */}
                    <div className="bg-card p-6 rounded-3xl shadow-lg border border-border">
                        <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-primary" /> Date to Timestamp
                        </h3>
                        <div className="flex gap-2 mb-1">
                            <input
                                type="datetime-local"
                                value={reverseInput}
                                onChange={e => setReverseInput(e.target.value)}
                                aria-label="Date and time (local)"
                                className="flex-1 min-w-0 p-3 bg-secondary border border-border rounded-xl font-mono text-sm"
                            />
                            <span className="p-3 bg-secondary rounded-xl text-muted-foreground shrink-0" aria-hidden="true"><ArrowRight className="w-5 h-5" /></span>
                        </div>
                        <p className="text-xs text-muted-foreground font-bold mb-4">Read as your local time.</p>

                        {fromDate?.error && (
                            <p role="alert" className="p-4 bg-destructive/10 text-destructive rounded-xl font-bold text-sm">{fromDate.error}</p>
                        )}
                        {fromDate?.date && (
                            <div className="p-4 bg-secondary rounded-xl border border-border space-y-3">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-xs font-bold text-muted-foreground uppercase">Epoch seconds</span>
                                    <span className="flex items-center gap-2 font-mono font-bold text-foreground">
                                        {fromDate.seconds}
                                        <CopyIconButton text={String(fromDate.seconds)} label="epoch seconds" />
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-xs font-bold text-muted-foreground uppercase">Epoch milliseconds</span>
                                    <span className="flex items-center gap-2 font-mono font-bold text-foreground">
                                        {fromDate.milliseconds}
                                        <CopyIconButton text={String(fromDate.milliseconds)} label="epoch milliseconds" />
                                    </span>
                                </div>
                                <Row label="Relative" value={relativeFromNow(fromDate.date)} />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ToolLayout>
    )
}

function Row({ label, value, copyText, mono }) {
    return (
        <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-bold text-muted-foreground uppercase shrink-0 pt-0.5">{label}</span>
            <span className={`flex items-start gap-2 text-right font-bold text-foreground break-all ${mono ? 'font-mono text-sm' : ''}`}>
                {value}
                {copyText !== undefined && <CopyIconButton text={copyText} label={label} />}
            </span>
        </div>
    )
}
