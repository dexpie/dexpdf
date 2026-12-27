import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

// Parses #RGB / #RRGGBB (with or without '#') to {r,g,b}, or null.
function parseHexColor(val) {
    const cleaned = String(val).trim().replace(/^#/, '')
    if (/^[0-9a-f]{3}$/i.test(cleaned)) {
        return {
            r: parseInt(cleaned[0] + cleaned[0], 16),
            g: parseInt(cleaned[1] + cleaned[1], 16),
            b: parseInt(cleaned[2] + cleaned[2], 16),
        }
    }
    if (/^[0-9a-f]{6}$/i.test(cleaned)) {
        return {
            r: parseInt(cleaned.slice(0, 2), 16),
            g: parseInt(cleaned.slice(2, 4), 16),
            b: parseInt(cleaned.slice(4, 6), 16),
        }
    }
    return null
}

function rgbToHexString({ r, g, b }) {
    const part = (n) => Math.round(n).toString(16).padStart(2, '0')
    return `#${part(r)}${part(g)}${part(b)}`.toUpperCase()
}

function hslToRgb(h, s, l) {
    const sn = s / 100
    const ln = l / 100
    const c = (1 - Math.abs(2 * ln - 1)) * sn
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
    const m = ln - c / 2
    let rgb
    if (h < 60) rgb = [c, x, 0]
    else if (h < 120) rgb = [x, c, 0]
    else if (h < 180) rgb = [0, c, x]
    else if (h < 240) rgb = [0, x, c]
    else if (h < 300) rgb = [x, 0, c]
    else rgb = [c, 0, x]
    return {
        r: Math.round((rgb[0] + m) * 255),
        g: Math.round((rgb[1] + m) * 255),
        b: Math.round((rgb[2] + m) * 255),
    }
}

function cmykToRgb(c, m, y, k) {
    const cn = c / 100
    const mn = m / 100
    const yn = y / 100
    const kn = k / 100
    return {
        r: Math.round(255 * (1 - cn) * (1 - kn)),
        g: Math.round(255 * (1 - mn) * (1 - kn)),
        b: Math.round(255 * (1 - yn) * (1 - kn)),
    }
}

function CopyFormatButton({ text, label }) {
    const { copied, copy } = useCopied()
    return (
        <button
            onClick={() => copy(text)}
            aria-label={copied ? `${label} copied` : `Copy ${label}`}
            className="p-2 text-muted-foreground hover:text-primary"
        >
            {copied ? <Check className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5" />}
        </button>
    )
}

export default function ColorConverterTool() {
    const [hex, setHex] = useState('#3B82F6')
    const [rgb, setRgb] = useState({ r: 59, g: 130, b: 246 })
    const [hsl, setHsl] = useState({ h: 217, s: 91, l: 60 })
    const [cmyk, setCmyk] = useState({ c: 76, m: 47, y: 0, k: 4 })

    const previewHex = rgbToHexString(rgb)
    const pickerHex = parseHexColor(hex) ? rgbToHexString(parseHexColor(hex)) : previewHex

    // Update all when HEX changes (3- or 6-digit, with or without '#')
    const handleHex = (val) => {
        setHex(val)
        const parsed = parseHexColor(val)
        if (parsed) {
            updateFromRgb(parsed.r, parsed.g, parsed.b, false) // don't update hex back
        }
    }

    const normalizeHex = () => {
        const parsed = parseHexColor(hex)
        if (parsed) setHex(rgbToHexString(parsed))
    }

    const updateFromRgb = (r, g, b, updateHex = true) => {
        setRgb({ r, g, b })

        if (updateHex) {
            const toHex = (c) => {
                const hex = c.toString(16)
                return hex.length === 1 ? '0' + hex : hex
            }
            setHex('#' + toHex(r) + toHex(g) + toHex(b))
        }

        // RGB to HSL
        let r1 = r / 255, g1 = g / 255, b1 = b / 255
        let max = Math.max(r1, g1, b1), min = Math.min(r1, g1, b1)
        let h, s, l = (max + min) / 2

        if (max === min) {
            h = s = 0
        } else {
            let d = max - min
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
            if (max === r1) h = (g1 - b1) / d + (g1 < b1 ? 6 : 0)
            else if (max === g1) h = (b1 - r1) / d + 2
            else h = (r1 - g1) / d + 4
            h /= 6
        }
        setHsl({ h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) })

        // RGB to CMYK
        let k = 1 - Math.max(r1, g1, b1)
        let c = (1 - r1 - k) / (1 - k) || 0
        let m = (1 - g1 - k) / (1 - k) || 0
        let y = (1 - b1 - k) / (1 - k) || 0
        setCmyk({ c: Math.round(c * 100), m: Math.round(m * 100), y: Math.round(y * 100), k: Math.round(k * 100) })
    }

    const updateFromHsl = (key, raw) => {
        const limits = { h: [0, 359], s: [0, 100], l: [0, 100] }
        const [lo, hi] = limits[key]
        const parsed = parseInt(raw, 10)
        const value = Number.isNaN(parsed) ? 0 : Math.min(hi, Math.max(lo, parsed))
        const next = { ...hsl, [key]: value }
        setHsl(next)
        const { r, g, b } = hslToRgb(next.h, next.s, next.l)
        updateFromRgb(r, g, b)
    }

    const updateFromCmyk = (key, raw) => {
        const parsed = parseInt(raw, 10)
        const value = Number.isNaN(parsed) ? 0 : Math.min(100, Math.max(0, parsed))
        const next = { ...cmyk, [key]: value }
        setCmyk(next)
        const { r, g, b } = cmykToRgb(next.c, next.m, next.y, next.k)
        updateFromRgb(r, g, b)
    }

    return (
        <ToolLayout title="Color Converter" description="Convert between HEX, RGB, HSL, and CMYK.">
            <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-8">
                {/* Visual Preview */}
                <div className="w-full md:w-64 flex flex-col gap-4">
                    <div
                        className="w-full aspect-square rounded-3xl shadow-lg border-4 border-white dark:border-card ring-1 ring-slate-200 dark:ring-border"
                        style={{ backgroundColor: previewHex }}
                    />
                    <div className="bg-card p-4 rounded-2xl text-center shadow-sm border border-border">
                        <div className="text-muted-foreground text-xs font-bold uppercase mb-1">Preview · {previewHex}</div>
                        <input
                            type="color"
                            value={pickerHex}
                            onChange={e => handleHex(e.target.value)}
                            className="w-full h-10 cursor-pointer"
                        />
                    </div>
                </div>

                {/* Converters */}
                <div className="flex-1 space-y-4">
                    {/* HEX */}
                    <div className="bg-card p-6 rounded-2xl shadow-sm border border-border flex justify-between items-center group">
                        <div>
                            <div className="text-muted-foreground text-xs font-bold uppercase mb-1">HEX</div>
                            <input
                                value={hex}
                                onChange={e => handleHex(e.target.value)}
                                onBlur={normalizeHex}
                                aria-label="HEX color"
                                className="font-mono text-xl font-bold text-foreground outline-none uppercase w-full bg-transparent"
                            />
                            {!parseHexColor(hex) && (
                                <p className="text-xs font-bold text-destructive mt-1">Use #RGB or #RRGGBB, e.g. #3B82F6</p>
                            )}
                        </div>
                        <CopyFormatButton text={previewHex} label="HEX color" />
                    </div>

                    {/* RGB */}
                    <div className="bg-card p-6 rounded-2xl shadow-sm border border-border group">
                        <div className="flex justify-between items-center mb-2">
                            <div className="text-muted-foreground text-xs font-bold uppercase">RGB</div>
                            <CopyFormatButton text={`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`} label="RGB color" />
                        </div>
                        <div className="flex gap-4">
                            {['r', 'g', 'b'].map(k => (
                                <div key={k} className="flex-1">
                                    <label className="text-xs font-bold text-muted-foreground uppercase block mb-1">{k}</label>
                                    <input
                                        type="number" min="0" max="255"
                                        value={rgb[k]}
                                        onChange={e => {
                                            const val = Math.min(255, Math.max(0, parseInt(e.target.value) || 0))
                                            const newRgb = { ...rgb, [k]: val }
                                            updateFromRgb(newRgb.r, newRgb.g, newRgb.b)
                                        }}
                                        className="w-full bg-secondary border border-border rounded-lg px-2 py-1 font-mono font-bold"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* HSL */}
                    <div className="bg-card p-6 rounded-2xl shadow-sm border border-border group">
                        <div className="flex justify-between items-center mb-2">
                            <div className="text-muted-foreground text-xs font-bold uppercase">HSL</div>
                            <CopyFormatButton text={`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`} label="HSL color" />
                        </div>
                        <div className="flex gap-4">
                            {['h', 's', 'l'].map(k => (
                                <div key={k} className="flex-1">
                                    <label className="text-xs font-bold text-muted-foreground uppercase block mb-1">{k}{k !== 'h' ? ' %' : '°'}</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max={k === 'h' ? 359 : 100}
                                        value={hsl[k]}
                                        onChange={e => updateFromHsl(k, e.target.value)}
                                        className="w-full bg-secondary border border-border rounded-lg px-2 py-1 font-mono font-bold"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* CMYK */}
                    <div className="bg-card p-6 rounded-2xl shadow-sm border border-border group">
                        <div className="flex justify-between items-center mb-2">
                            <div className="text-muted-foreground text-xs font-bold uppercase">CMYK</div>
                            <CopyFormatButton text={`cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`} label="CMYK color" />
                        </div>
                        <div className="flex gap-4">
                            {['c', 'm', 'y', 'k'].map(k => (
                                <div key={k} className="flex-1">
                                    <label className="text-xs font-bold text-muted-foreground uppercase block mb-1">{k} %</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={cmyk[k]}
                                        onChange={e => updateFromCmyk(k, e.target.value)}
                                        className="w-full bg-secondary border border-border rounded-lg px-2 py-1 font-mono font-bold"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </ToolLayout>
    )
}
