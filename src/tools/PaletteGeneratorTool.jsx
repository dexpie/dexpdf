import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

// Simple HSL to Hex helper
function hslToHex(h, s, l) {
    l /= 100;
    const a = s * Math.min(l, 1 - l) / 100;
    const f = n => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

export default function PaletteGeneratorTool() {
    const [baseHue, setBaseHue] = useState(200)
    const [harmony, setHarmony] = useState('analogous')

    const generatePalette = (hue, mode) => {
        // Each swatch is { offset, s, l }; repeated hues get different
        // lightness/saturation so all five colors are actually distinct.
        const specs = {
            analogous: [
                { offset: -60, s: 70, l: 55 },
                { offset: -30, s: 70, l: 50 },
                { offset: 0, s: 70, l: 50 },
                { offset: 30, s: 70, l: 50 },
                { offset: 60, s: 70, l: 55 },
            ],
            monochromatic: [88, 72, 56, 40, 24].map(l => ({ offset: 0, s: 70, l })),
            triadic: [
                { offset: 0, s: 65, l: 55 },
                { offset: 120, s: 65, l: 55 },
                { offset: 240, s: 65, l: 55 },
                { offset: 120, s: 65, l: 35 },
                { offset: 240, s: 65, l: 75 },
            ],
            complementary: [
                { offset: 0, s: 70, l: 50 },
                { offset: 180, s: 70, l: 50 },
                { offset: 0, s: 70, l: 72 },
                { offset: 180, s: 70, l: 30 },
                { offset: 0, s: 70, l: 32 },
            ],
            split: [
                { offset: 0, s: 70, l: 50 },
                { offset: 150, s: 70, l: 55 },
                { offset: 210, s: 70, l: 55 },
                { offset: 150, s: 70, l: 35 },
                { offset: 210, s: 60, l: 72 },
            ],
        }

        return (specs[mode] || specs.analogous).map(({ offset, s, l }) => {
            let h = (hue + offset) % 360
            if (h < 0) h += 360
            return {
                hex: hslToHex(h, s, l),
                hsl: `hsl(${Math.round(h)}, ${s}%, ${l}%)`,
            }
        })
    }

    const colors = generatePalette(baseHue, harmony)

    return (
        <ToolLayout title="Palette Generator" description="Create harmonious color schemes instantly.">
            <div className="max-w-6xl mx-auto space-y-8">

                {/* Controls */}
                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-wrap gap-6 items-center justify-between">
                    <div className="flex items-center gap-4 flex-1 min-w-[300px]">
                        <label className="font-bold text-muted-foreground">Base Hue</label>
                        <input
                            type="range"
                            min="0"
                            max="360"
                            value={baseHue}
                            onChange={e => setBaseHue(Number(e.target.value))}
                            className="flex-1 h-3 bg-gradient-to-r from-red-500 via-green-500 to-blue-500 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        {['analogous', 'monochromatic', 'triadic', 'complementary', 'split'].map(m => (
                            <button
                                key={m}
                                onClick={() => setHarmony(m)}
                                className={`px-4 py-2 rounded-full font-bold text-sm capitalize transition-all ${harmony === m ? 'bg-primary text-primary-foreground shadow-lg' : 'bg-secondary text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Palette Display */}
                <div className="h-96 sm:h-96 rounded-3xl overflow-hidden shadow-2xl flex flex-col sm:flex-row">
                    {colors.map((c, i) => (
                        <PaletteSwatch key={`${c.hex}-${i}`} color={c} />
                    ))}
                </div>
                <p className="text-center text-xs text-muted-foreground font-bold">Tap or click a swatch to copy its HEX value.</p>

            </div>
        </ToolLayout>
    )
}

function PaletteSwatch({ color }) {
    const { copied, copy } = useCopied()
    return (
        <button
            onClick={() => copy(color.hex)}
            title={`Copy ${color.hex}`}
            aria-label={copied ? `${color.hex} copied` : `Copy ${color.hex}`}
            className="flex-1 flex flex-col justify-end p-4 transition-all hover:flex-[1.5] focus:flex-[1.5] group relative text-left min-h-[3.5rem]"
            style={{ backgroundColor: color.hex }}
        >
            <span className="bg-card/90 backdrop-blur rounded-xl p-3 shadow-lg">
                <span className="flex items-center gap-2 font-black text-base sm:text-xl text-foreground uppercase tracking-wider">
                    {copied ? <Check className="w-4 h-4 text-green-600 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                    {copied ? 'Copied!' : color.hex}
                </span>
                <span className="hidden sm:block text-xs font-bold text-muted-foreground mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {color.hsl}
                </span>
            </span>
        </button>
    )
}
