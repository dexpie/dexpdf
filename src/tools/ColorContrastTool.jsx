import React, { useState, useMemo } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { CheckCircle, XCircle, RefreshCw, Wand2 } from 'lucide-react'

// Returns {r,g,b} for #RGB/#RRGGBB (the '#' is optional), or null when invalid.
function hexToRgb(hex) {
    const cleaned = String(hex).trim().replace(/^#/, '')
    if (/^[a-f\d]{3}$/i.test(cleaned)) {
        return {
            r: parseInt(cleaned[0] + cleaned[0], 16),
            g: parseInt(cleaned[1] + cleaned[1], 16),
            b: parseInt(cleaned[2] + cleaned[2], 16),
        }
    }
    if (/^[a-f\d]{6}$/i.test(cleaned)) {
        return {
            r: parseInt(cleaned.slice(0, 2), 16),
            g: parseInt(cleaned.slice(2, 4), 16),
            b: parseInt(cleaned.slice(4, 6), 16),
        }
    }
    return null
}

function rgbToHex({ r, g, b }) {
    const part = (n) => Math.round(n).toString(16).padStart(2, '0')
    return `#${part(r)}${part(g)}${part(b)}`
}

function rgbToHsl({ r, g, b }) {
    const rn = r / 255
    const gn = g / 255
    const bn = b / 255
    const max = Math.max(rn, gn, bn)
    const min = Math.min(rn, gn, bn)
    const l = (max + min) / 2
    if (max === min) return { h: 0, s: 0, l }
    const d = max - min
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    let h
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    return { h: h * 60, s, l }
}

function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
    const m = l - c / 2
    let rgb
    if (h < 60) rgb = [c, x, 0]
    else if (h < 120) rgb = [x, c, 0]
    else if (h < 180) rgb = [0, c, x]
    else if (h < 240) rgb = [0, x, c]
    else if (h < 300) rgb = [x, 0, c]
    else rgb = [c, 0, x]
    return { r: (rgb[0] + m) * 255, g: (rgb[1] + m) * 255, b: (rgb[2] + m) * 255 }
}

function luminance({ r, g, b }) {
    const channel = (v) => {
        const n = v / 255
        return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4)
    }
    return channel(r) * 0.2126 + channel(g) * 0.7152 + channel(b) * 0.0722
}

function contrastRatio(rgbA, rgbB) {
    const l1 = luminance(rgbA)
    const l2 = luminance(rgbB)
    const lighter = Math.max(l1, l2)
    const darker = Math.min(l1, l2)
    return (lighter + 0.05) / (darker + 0.05)
}

// Nearest lightness-only adjustment of the text color that reaches `target`.
function suggestPassingColor(fgRgb, bgRgb, target = 4.5) {
    const { h, s, l } = rgbToHsl(fgRgb)
    const attempts = []
    for (const direction of [-1, 1]) {
        for (let step = 1; step <= 1000; step += 1) {
            const nextL = l + direction * step * 0.001
            if (nextL < 0 || nextL > 1) break
            const candidate = hslToRgb(h, s, nextL)
            if (contrastRatio(candidate, bgRgb) >= target) {
                attempts.push({ steps: step, rgb: candidate })
                break
            }
        }
    }
    if (!attempts.length) return null
    attempts.sort((a, b) => a.steps - b.steps)
    return rgbToHex(attempts[0].rgb)
}

export default function ColorContrastTool() {
    const [fg, setFg] = useState('#000000')
    const [bg, setBg] = useState('#ffffff')

    const fgRgb = useMemo(() => hexToRgb(fg), [fg])
    const bgRgb = useMemo(() => hexToRgb(bg), [bg])

    const ratio = fgRgb && bgRgb ? contrastRatio(fgRgb, bgRgb) : null
    const score = {
        aaLarge: ratio !== null && ratio >= 3,
        aa: ratio !== null && ratio >= 4.5,
        aaaLarge: ratio !== null && ratio >= 4.5,
        aaa: ratio !== null && ratio >= 7,
    }

    const suggestion = fgRgb && bgRgb && ratio !== null && ratio < 4.5
        ? suggestPassingColor(fgRgb, bgRgb)
        : null

    const fgPickerValue = fgRgb ? rgbToHex(fgRgb) : '#000000'
    const bgPickerValue = bgRgb ? rgbToHex(bgRgb) : '#ffffff'

    const swap = () => {
        setFg(bg)
        setBg(fg)
    }

    return (
        <ToolLayout title="Contrast Checker" description="Ensure your colors meet WCAG accessibility standards.">
            <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Inputs */}
                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-col gap-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-muted-foreground uppercase">Text Color</label>
                            <div className="flex gap-2">
                                <input type="color" value={fgPickerValue} onChange={e => setFg(e.target.value)} className="w-12 h-12 rounded-xl cursor-pointer shadow-sm border border-border p-1 bg-card" />
                                <input type="text" value={fg} onChange={e => setFg(e.target.value)} aria-label="Text color hex" className={`flex-1 min-w-0 p-3 bg-secondary rounded-xl font-bold uppercase ${!fgRgb ? 'text-destructive ring-2 ring-destructive/50' : ''}`} />
                            </div>
                            {!fgRgb && <p className="text-xs font-bold text-destructive">Enter #RGB or #RRGGBB.</p>}
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-muted-foreground uppercase">Background</label>
                            <div className="flex gap-2">
                                <input type="color" value={bgPickerValue} onChange={e => setBg(e.target.value)} className="w-12 h-12 rounded-xl cursor-pointer shadow-sm border border-border p-1 bg-card" />
                                <input type="text" value={bg} onChange={e => setBg(e.target.value)} aria-label="Background color hex" className={`flex-1 min-w-0 p-3 bg-secondary rounded-xl font-bold uppercase ${!bgRgb ? 'text-destructive ring-2 ring-destructive/50' : ''}`} />
                            </div>
                            {!bgRgb && <p className="text-xs font-bold text-destructive">Enter #RGB or #RRGGBB.</p>}
                        </div>
                    </div>

                    <button onClick={swap} aria-label="Swap text and background colors" className="mx-auto p-2 bg-secondary rounded-full hover:bg-secondary transition-colors">
                        <RefreshCw className="w-5 h-5 text-muted-foreground" />
                    </button>

                    {suggestion && (
                        <button
                            onClick={() => setFg(suggestion)}
                            className="mx-auto flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground font-bold text-sm hover:opacity-90"
                        >
                            <Wand2 className="w-4 h-4" />
                            Fix text color to <span className="font-mono uppercase">{suggestion}</span> (passes AA)
                        </button>
                    )}

                    {/* Preview */}
                    <div
                        className="p-8 rounded-2xl flex flex-col justify-center items-center gap-4 text-center transition-colors border border-border h-48"
                        style={{ backgroundColor: bgPickerValue, color: fgPickerValue }}
                    >
                        <h3 className="text-2xl font-bold">Preview Text</h3>
                        <p className="text-sm opacity-80 max-w-xs">
                            This is how your text looks on the background. Ensure it is readable for everyone.
                        </p>
                    </div>
                </div>

                {/* Score Card */}
                <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col justify-between">
                    <div className="text-center mb-8">
                        <div className="text-slate-400 font-bold uppercase text-sm mb-2">Contrast Ratio</div>
                        <div className={`text-6xl font-black ${ratio === null ? 'text-slate-500' : ratio < 3 ? 'text-red-500' : ratio < 4.5 ? 'text-yellow-500' : 'text-green-500'}`}>
                            {ratio === null ? '—' : ratio.toFixed(2)}
                        </div>
                        {ratio === null && <p className="text-slate-400 text-sm font-bold mt-2">Fix the highlighted hex value to see the ratio.</p>}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <ScoreItem label="AA Normal" pass={score.aa} />
                        <ScoreItem label="AA Large" pass={score.aaLarge} />
                        <ScoreItem label="AAA Normal" pass={score.aaa} />
                        <ScoreItem label="AAA Large" pass={score.aaaLarge} />
                    </div>
                </div>

            </div>
        </ToolLayout>
    )
}

function ScoreItem({ label, pass }) {
    return (
        <div className={`p-4 rounded-xl border-2 flex items-center justify-between ${pass ? 'bg-green-500/10 border-green-500/50 text-green-400' : 'bg-red-500/10 border-red-500/50 text-red-400'
            }`}>
            <span className="font-bold text-sm">{label}</span>
            {pass ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
        </div>
    )
}
