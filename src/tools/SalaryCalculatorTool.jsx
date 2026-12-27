import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'

const fmtMoney = (n) => (Number.isFinite(n) ? n : 0).toLocaleString(undefined, { maximumFractionDigits: 2 })

export default function SalaryCalculatorTool() {
    const [amount, setAmount] = useState(25)
    const [period, setPeriod] = useState('Hourly')
    const [hoursPerWeek, setHoursPerWeek] = useState(40)

    const safeAmount = Math.max(0, Number(amount) || 0)
    const rawHours = Number(hoursPerWeek)
    const hoursValid = Number.isFinite(rawHours) && rawHours > 0 && rawHours <= 168
    const safeHours = hoursValid ? rawHours : 40

    const calc = () => {
        let hourly = 0
        if (period === 'Hourly') hourly = safeAmount
        if (period === 'Daily') hourly = safeAmount / 8
        if (period === 'Weekly') hourly = safeAmount / safeHours
        if (period === 'Bi-Weekly') hourly = safeAmount / (safeHours * 2)
        if (period === 'Monthly') hourly = safeAmount / (safeHours * 4.33)
        if (period === 'Annual') hourly = safeAmount / (safeHours * 52)

        return {
            Hourly: hourly,
            Daily: hourly * 8,
            Weekly: hourly * safeHours,
            'Bi-Weekly': hourly * safeHours * 2,
            Monthly: hourly * safeHours * 4.33,
            Annual: hourly * safeHours * 52
        }
    }

    const results = calc()

    return (
        <ToolLayout title="Salary Calculator" description="Convert between hourly, monthly, and annual income.">
            <div className="max-w-4xl mx-auto space-y-8">

                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-1 md:col-span-1">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Amount</label>
                        <input
                            type="number" min="0" value={amount} onChange={e => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full p-4 bg-secondary rounded-xl font-bold border border-border outline-none focus:ring-2 ring-primary"
                        />
                    </div>
                    <div className="space-y-1 md:col-span-1">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Per</label>
                        <select
                            value={period} onChange={e => setPeriod(e.target.value)}
                            className="w-full p-4 bg-secondary rounded-xl font-bold border border-border outline-none"
                        >
                            {Object.keys(results).map(k => <option key={k} value={k}>{k}</option>)}
                        </select>
                    </div>
                    <div className="space-y-1 md:col-span-1">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Hours/Week</label>
                        <input
                            type="number" min="1" max="168" value={hoursPerWeek} onChange={e => setHoursPerWeek(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full p-4 bg-secondary rounded-xl font-bold border border-border outline-none focus:ring-2 ring-primary"
                        />
                        {!hoursValid && (
                            <p className="text-xs font-bold text-destructive">Enter 1–168 hours (using 40 for now).</p>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Object.entries(results).map(([key, value]) => (
                        <div key={key} className={`p-6 rounded-2xl shadow-sm border border-border flex flex-col ${period === key ? 'bg-primary/10 border-primary/30' : 'bg-card'}`}>
                            <span className="text-xs font-bold text-muted-foreground uppercase mb-2">{key}</span>
                            <span className={`text-2xl font-black break-all ${period === key ? 'text-primary' : 'text-foreground'}`}>
                                ${fmtMoney(value)}
                            </span>
                        </div>
                    ))}
                </div>

            </div>
        </ToolLayout>
    )
}
