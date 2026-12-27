import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'

// Safe display for money values: never render NaN / Infinity from cleared inputs.
const fmtMoney = (n) => (Number.isFinite(n) ? n : 0).toLocaleString(undefined, { maximumFractionDigits: 2 })

export default function InterestCalculatorTool() {
    const [principal, setPrincipal] = useState(10000)
    const [rate, setRate] = useState(7)
    const [time, setTime] = useState(10)
    const [type, setType] = useState('compound') // simple, compound

    const safePrincipal = Math.max(0, Number(principal) || 0)
    const safeRate = Number(rate) || 0
    const safeTime = Math.max(0, Number(time) || 0)

    const calculate = () => {
        if (type === 'simple') {
            return safePrincipal * (1 + (safeRate / 100 * safeTime))
        }
        return safePrincipal * Math.pow((1 + safeRate / 100), safeTime)
    }

    const total = calculate()
    const profit = total - safePrincipal
    const growth = safePrincipal > 0 && Number.isFinite(profit) ? (profit / safePrincipal) * 100 : 0

    return (
        <ToolLayout title="Interest Calculator" description="Compute simple or compound interest growth.">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">

                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border space-y-6">
                    <Input label="Principal Amount ($)" value={principal} onChange={setPrincipal} min="0" />
                    <Input label="Annual Rate (%)" value={rate} onChange={setRate} step="0.1" min="-100" />
                    <Input label="Time Period (Years)" value={time} onChange={setTime} min="0" />

                    <div className="space-y-1">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Type</label>
                        <select
                            value={type} onChange={e => setType(e.target.value)}
                            className="w-full p-4 bg-secondary rounded-xl font-bold border border-border outline-none"
                        >
                            <option value="compound">Compound Interest</option>
                            <option value="simple">Simple Interest</option>
                        </select>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-green-500 to-emerald-700 rounded-3xl shadow-xl p-8 text-white flex flex-col justify-center gap-6">
                    <div>
                        <div className="text-green-100 font-bold uppercase text-xs mb-1">Total Value</div>
                        <div className="text-5xl font-black tracking-tight break-all">
                            ${fmtMoney(total)}
                        </div>
                    </div>

                    <div className="h-px bg-card/20" />

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <div className="text-green-100 font-bold uppercase text-xs mb-1">Total Interest</div>
                            <div className="text-2xl font-bold text-green-200">
                                +${fmtMoney(profit)}
                            </div>
                        </div>
                        <div>
                            <div className="text-green-100 font-bold uppercase text-xs mb-1">Total Growth</div>
                            <div className="text-2xl font-bold text-green-200">
                                {growth.toFixed(1)}%
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </ToolLayout>
    )
}

function Input({ label, value, onChange, step = 1, min }) {
    return (
        <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground uppercase">{label}</label>
            <input
                type="number" value={value} onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))} step={step} min={min}
                className="w-full p-4 bg-secondary rounded-xl font-bold border border-border outline-none focus:ring-2 ring-primary"
            />
        </div>
    )
}
