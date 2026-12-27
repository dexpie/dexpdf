import React, { useMemo, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { ArrowRight, Clock } from 'lucide-react'

const TIMEZONES = [
    'UTC', 'America/Los_Angeles', 'America/New_York', 'America/Chicago', 'America/Toronto', 'America/Sao_Paulo',
    'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Moscow',
    'Asia/Dubai', 'Asia/Kolkata', 'Asia/Bangkok', 'Asia/Jakarta', 'Asia/Singapore', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Seoul',
    'Australia/Sydney', 'Pacific/Auckland'
]

const pretty = (s) => s.replace(/_/g, ' ')

function partsInZone(date, zone) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(date)
    const get = (type) => Number(parts.find(p => p.type === type)?.value ?? 0)
    return {
        year: get('year'),
        month: get('month'),
        day: get('day'),
        hour: get('hour') % 24,
        minute: get('minute'),
        second: get('second'),
    }
}

// Offset of a zone from UTC, in minutes, at a given instant.
function zoneOffsetMinutes(date, zone) {
    const p = partsInZone(date, zone)
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
    const truncated = Math.floor(date.getTime() / 1000) * 1000
    return Math.round((asUtc - truncated) / 60000)
}

// Finds the UTC instant at which `zone` clocks read the given wall time.
// Iteratively corrects a UTC guess using the zone's offset (handles DST).
function zonedWallTimeToUtc({ year, month, day, hour, minute }, zone) {
    let utc = Date.UTC(year, month - 1, day, hour, minute, 0)
    for (let i = 0; i < 3; i += 1) {
        const offset = zoneOffsetMinutes(new Date(utc), zone)
        const next = Date.UTC(year, month - 1, day, hour, minute, 0) - offset * 60000
        if (next === utc) break
        utc = next
    }
    return new Date(utc)
}

function formatOffsetDiff(minutes) {
    const sign = minutes > 0 ? '+' : minutes < 0 ? '−' : ''
    const abs = Math.abs(minutes)
    const h = Math.floor(abs / 60)
    const m = abs % 60
    return m ? `${sign}${h}h ${m}m` : `${sign}${h}h`
}

export default function TimezoneConverterTool() {
    const today = new Date().toISOString().split('T')[0]
    const [sourceTime, setSourceTime] = useState('12:00')
    const [sourceDate, setSourceDate] = useState(today)
    const [sourceZone, setSourceZone] = useState('UTC')
    const [targetZone, setTargetZone] = useState('Asia/Tokyo')

    const conversion = useMemo(() => {
        const [year, month, day] = sourceDate.split('-').map(Number)
        const [hour, minute] = sourceTime.split(':').map(Number)
        if (!year || !month || !day || Number.isNaN(hour) || Number.isNaN(minute)) return null

        const utc = zonedWallTimeToUtc({ year, month, day, hour, minute }, sourceZone)
        const targetParts = partsInZone(utc, targetZone)
        const diffMinutes = zoneOffsetMinutes(utc, targetZone) - zoneOffsetMinutes(utc, sourceZone)

        const dayShift = Math.round(
            (Date.UTC(targetParts.year, targetParts.month - 1, targetParts.day)
                - Date.UTC(year, month - 1, day)) / 86400000
        )

        return {
            utc,
            targetParts,
            diffMinutes,
            dayShift,
            sourceLabel: utc.toLocaleString('en-US', {
                timeZone: sourceZone, weekday: 'short', month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
            }),
            targetLabel: utc.toLocaleString('en-US', {
                timeZone: targetZone, weekday: 'short', month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
            }),
            targetTime: utc.toLocaleTimeString('en-US', {
                timeZone: targetZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
            }),
            targetDate: utc.toLocaleDateString('en-US', {
                timeZone: targetZone, weekday: 'long', month: 'short', day: 'numeric', year: 'numeric',
            }),
        }
    }, [sourceDate, sourceTime, sourceZone, targetZone])

    const swap = () => {
        setSourceZone(targetZone)
        setTargetZone(sourceZone)
    }

    const zoneOptions = TIMEZONES.map(z => <option key={z} value={z}>{pretty(z)}</option>)

    return (
        <ToolLayout title="Timezone Converter" description="Convert a date and time between cities, with daylight-saving handled.">
            <div className="max-w-4xl mx-auto flex flex-col items-center gap-8">

                {/* Input */}
                <div className="flex flex-col md:flex-row flex-wrap items-end justify-center gap-4 bg-card p-6 rounded-3xl shadow-lg border border-border w-full">
                    <label className="flex flex-col gap-2">
                        <span className="text-xs font-bold text-muted-foreground uppercase">Date</span>
                        <input
                            type="date" value={sourceDate} onChange={e => setSourceDate(e.target.value)}
                            className="p-3 bg-secondary border border-border rounded-xl font-bold"
                        />
                    </label>
                    <label className="flex flex-col gap-2">
                        <span className="text-xs font-bold text-muted-foreground uppercase">Time</span>
                        <input
                            type="time" value={sourceTime} onChange={e => setSourceTime(e.target.value)}
                            className="p-3 bg-secondary border border-border rounded-xl font-bold"
                        />
                    </label>
                    <label className="flex flex-col gap-2">
                        <span className="text-xs font-bold text-muted-foreground uppercase">From</span>
                        <select value={sourceZone} onChange={e => setSourceZone(e.target.value)} className="p-3 bg-secondary border border-border rounded-xl font-bold min-w-[200px]">
                            {zoneOptions}
                        </select>
                    </label>
                    <button onClick={swap} aria-label="Swap zones" className="p-3 bg-primary text-primary-foreground rounded-full hover:scale-110 transition-transform">
                        <ArrowRight className="w-6 h-6 rotate-90 md:rotate-0" />
                    </button>
                    <label className="flex flex-col gap-2">
                        <span className="text-xs font-bold text-muted-foreground uppercase">To</span>
                        <select value={targetZone} onChange={e => setTargetZone(e.target.value)} className="p-3 bg-secondary border border-border rounded-xl font-bold min-w-[200px]">
                            {zoneOptions}
                        </select>
                    </label>
                </div>

                {conversion ? (
                    <>
                        {/* Result */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
                            <div className="bg-card p-8 rounded-[2rem] shadow-xl border-l-[8px] border-primary">
                                <div className="flex items-center gap-3 mb-4">
                                    <Clock className="w-6 h-6 text-primary" />
                                    <h3 className="font-bold text-foreground text-lg">{pretty(sourceZone.split('/')[1] || sourceZone)}</h3>
                                </div>
                                <div className="text-5xl font-black text-foreground mb-2 tabular-nums">{sourceTime}</div>
                                <div className="text-muted-foreground font-bold">{conversion.sourceLabel}</div>
                            </div>

                            <div className="bg-card p-8 rounded-[2rem] shadow-xl border-l-[8px] border-primary">
                                <div className="flex items-center gap-3 mb-4">
                                    <Clock className="w-6 h-6 text-primary" />
                                    <h3 className="font-bold text-foreground text-lg">{pretty(targetZone.split('/')[1] || targetZone)}</h3>
                                </div>
                                <div className="text-5xl font-black text-foreground mb-2 tabular-nums">{conversion.targetTime}</div>
                                <div className="text-muted-foreground font-bold">{conversion.targetDate}</div>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <span className="inline-block px-3 py-1 bg-primary/10 text-primary rounded-lg font-bold text-sm">
                                        {conversion.diffMinutes === 0 ? 'Same time' : `${formatOffsetDiff(conversion.diffMinutes)} from source`}
                                    </span>
                                    {conversion.dayShift === 1 && <span className="inline-block px-3 py-1 bg-secondary text-muted-foreground rounded-lg font-bold text-sm">Next day there</span>}
                                    {conversion.dayShift === -1 && <span className="inline-block px-3 py-1 bg-secondary text-muted-foreground rounded-lg font-bold text-sm">Previous day there</span>}
                                </div>
                            </div>
                        </div>

                        {/* Office-hours overlap at the converted moment */}
                        <div className="text-center p-8 bg-secondary rounded-3xl w-full">
                            <h4 className="font-bold text-muted-foreground mb-4">9-to-5 Overlap for This Moment</h4>
                            <div className="flex justify-center gap-1 overflow-x-auto pb-4">
                                {Array.from({ length: 24 }).map((_, i) => {
                                    const sourceMinutes = i * 60
                                    const targetMinutes = ((sourceMinutes + conversion.diffMinutes) % 1440 + 1440) % 1440
                                    const isWorkS = sourceMinutes >= 9 * 60 && sourceMinutes < 18 * 60
                                    const isWorkT = targetMinutes >= 9 * 60 && targetMinutes < 18 * 60
                                    const overlap = isWorkS && isWorkT
                                    const targetLabel = `${String(Math.floor(targetMinutes / 60)).padStart(2, '0')}:${String(targetMinutes % 60).padStart(2, '0')}`

                                    return (
                                        <div key={i} className="flex flex-col items-center gap-1 shrink-0">
                                            <div className={`w-8 h-20 rounded-lg flex items-center justify-center text-xs font-bold ${overlap ? 'bg-green-500 text-white' : isWorkS ? 'bg-blue-300 text-blue-900' : 'bg-card text-muted-foreground'}`}>
                                                {i}
                                            </div>
                                            <div className="text-[10px] text-muted-foreground font-mono">{targetLabel}</div>
                                        </div>
                                    )
                                })}
                            </div>
                            <div className="flex flex-wrap gap-4 justify-center text-xs font-bold text-muted-foreground mt-2">
                                <span className="flex items-center gap-1"><div className="w-3 h-3 bg-green-500 rounded"></div> Work hours in both ({pretty(sourceZone.split('/')[1] || sourceZone)} → {pretty(targetZone.split('/')[1] || targetZone)})</span>
                                <span className="flex items-center gap-1"><div className="w-3 h-3 bg-blue-300 rounded"></div> Source work hours (9:00–17:59)</span>
                            </div>
                        </div>
                    </>
                ) : (
                    <p role="alert" className="text-center font-bold text-destructive bg-destructive/10 rounded-2xl px-6 py-4">Pick a valid date and time to convert.</p>
                )}

            </div>
        </ToolLayout>
    )
}
