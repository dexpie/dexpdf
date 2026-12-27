import React, { useState, useMemo } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { ArrowLeftRight, Ruler, Scale, Thermometer, Gauge, HardDrive } from 'lucide-react'

// Factors are "units per base unit", derived from exact definitions
// (1 in = 0.0254 m, 1 lb = 0.45359237 kg, 1 mi = 1609.344 m, ...).
// Data units use binary (1024-based) factors.
const CATEGORIES = {
    length: {
        icon: Ruler,
        units: {
            m: 1,
            km: 1 / 1000,
            cm: 100,
            mm: 1000,
            in: 1 / 0.0254,
            ft: 1 / 0.3048,
            yd: 1 / 0.9144,
            mi: 1 / 1609.344
        }
    },
    weight: {
        icon: Scale,
        units: {
            kg: 1,
            g: 1000,
            mg: 1000000,
            lb: 1 / 0.45359237,
            oz: 16 / 0.45359237
        }
    },
    speed: {
        icon: Gauge,
        units: {
            'm/s': 1,
            'km/h': 3.6,
            'mph': 3600 / 1609.344,
            'kn': 3600 / 1852
        }
    },
    data: {
        icon: HardDrive,
        units: {
            B: 1,
            KB: 1 / 1024,
            MB: 1 / (1024 * 1024),
            GB: 1 / (1024 * 1024 * 1024),
            TB: 1 / (1024 ** 4)
        }
    }
    // Temp is special case (formula based)
}

const TEMP_UNITS = ['C', 'F', 'K']

function formatResult(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return String(value ?? '')
    if (value !== 0 && Math.abs(value) < 0.000001) return value.toExponential(4)
    return value.toLocaleString('en-US', { maximumFractionDigits: 10 })
}

export default function UnitConverterTool() {
    const [category, setCategory] = useState('length')
    const [fromUnit, setFromUnit] = useState('m')
    const [toUnit, setToUnit] = useState('ft')
    const [amount, setAmount] = useState(1)

    const changeCategory = (next) => {
        setCategory(next)
        if (next === 'temp') {
            setFromUnit('C')
            setToUnit('F')
        } else {
            const units = Object.keys(CATEGORIES[next].units)
            setFromUnit(units[0])
            setToUnit(units[1] || units[0])
        }
    }

    const result = useMemo(() => {
        const val = parseFloat(amount)
        if (Number.isNaN(val)) return ''

        if (category === 'temp') {
            if (fromUnit === 'C' && toUnit === 'F') return (val * 9 / 5) + 32
            if (fromUnit === 'F' && toUnit === 'C') return (val - 32) * 5 / 9
            if (fromUnit === 'C' && toUnit === 'K') return val + 273.15
            if (fromUnit === 'K' && toUnit === 'C') return val - 273.15
            if (fromUnit === 'F' && toUnit === 'K') return (val - 32) * 5 / 9 + 273.15
            if (fromUnit === 'K' && toUnit === 'F') return (val - 273.15) * 9 / 5 + 32
            return val
        }

        const units = CATEGORIES[category].units
        if (!(fromUnit in units) || !(toUnit in units)) return ''
        return (val / units[fromUnit]) * units[toUnit]
    }, [amount, category, fromUnit, toUnit])

    const swap = () => {
        setFromUnit(toUnit)
        setToUnit(fromUnit)
    }

    const unitOptions = category === 'temp' ? TEMP_UNITS : Object.keys(CATEGORIES[category].units)

    return (
        <ToolLayout title="Unit Converter" description="Convert length, weight, temperature, and more.">
            <div className="max-w-4xl mx-auto">
                {/* Category Selector */}
                <div className="flex flex-wrap justify-center gap-4 mb-8">
                    {Object.keys(CATEGORIES).map(c => {
                        const Icon = CATEGORIES[c].icon
                        return (
                            <button
                                key={c}
                                onClick={() => changeCategory(c)}
                                className={`
                                    flex items-center gap-2 px-6 py-3 rounded-full font-bold capitalize transition-all
                                    ${category === c
                                        ? 'bg-primary text-primary-foreground shadow-lg scale-105'
                                        : 'bg-card text-muted-foreground hover:bg-secondary shadow-sm'}
                                `}
                            >
                                <Icon className="w-5 h-5" /> {c}
                            </button>
                        )
                    })}
                    <button
                        onClick={() => changeCategory('temp')}
                        className={`
                            flex items-center gap-2 px-6 py-3 rounded-full font-bold capitalize transition-all
                            ${category === 'temp'
                                ? 'bg-primary text-primary-foreground shadow-lg scale-105'
                                : 'bg-card text-muted-foreground hover:bg-secondary shadow-sm'}
                        `}
                    >
                        <Thermometer className="w-5 h-5" /> Temp
                    </button>
                </div>

                {/* Converter Card */}
                <div className="bg-card rounded-3xl p-8 shadow-2xl border border-border max-w-2xl mx-auto">
                    <div className="grid grid-cols-[1fr,auto,1fr] gap-4 items-center">
                        {/* From */}
                        <div className="space-y-4">
                            <label className="block text-sm font-bold text-muted-foreground uppercase">From</label>
                            <input
                                type="number"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                className="w-full text-3xl font-bold bg-secondary p-4 rounded-xl border border-border outline-none focus:ring-2 ring-primary"
                            />
                            <select
                                value={fromUnit}
                                onChange={e => setFromUnit(e.target.value)}
                                className="w-full p-3 rounded-xl bg-secondary font-bold text-foreground cursor-pointer"
                            >
                                {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                            </select>
                        </div>

                        {/* Swap Button */}
                        <div className="pt-6">
                            <button
                                onClick={swap}
                                aria-label="Swap units"
                                className="p-4 bg-primary text-primary-foreground rounded-full hover:scale-110 transition-transform shadow-xl"
                            >
                                <ArrowLeftRight className="w-6 h-6" />
                            </button>
                        </div>

                        {/* To */}
                        <div className="space-y-4">
                            <label className="block text-sm font-bold text-muted-foreground uppercase">To</label>
                            <div className="w-full text-3xl font-bold bg-primary/10 text-primary p-4 rounded-xl border border-primary/20 flex items-center overflow-x-auto whitespace-nowrap" title={typeof result === 'number' ? String(result) : undefined}>
                                {formatResult(result) || '—'}
                            </div>
                            <select
                                value={toUnit}
                                onChange={e => setToUnit(e.target.value)}
                                className="w-full p-3 rounded-xl bg-secondary font-bold text-foreground cursor-pointer"
                            >
                                {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
            </div>
        </ToolLayout>
    )
}
