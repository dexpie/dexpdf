import React, { useState, useMemo } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Sigma, BarChart, X } from 'lucide-react'

export default function StatisticsTool() {
    const [input, setInput] = useState('')

    const stats = useMemo(() => {
        const nums = input.split(/[\s,]+/).map(n => parseFloat(n)).filter(n => !isNaN(n)).sort((a, b) => a - b)
        if (nums.length === 0) return null

        const sum = nums.reduce((a, b) => a + b, 0)
        const mean = sum / nums.length

        let median = 0
        const mid = Math.floor(nums.length / 2)
        if (nums.length % 2 === 0) median = (nums[mid - 1] + nums[mid]) / 2
        else median = nums[mid]

        const variance = nums.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / nums.length
        const stdDev = Math.sqrt(variance)

        const frequencies = new Map()
        nums.forEach(n => frequencies.set(n, (frequencies.get(n) || 0) + 1))
        const maxFreq = Math.max(...frequencies.values())
        const modes = maxFreq > 1
            ? [...frequencies.entries()].filter(([, f]) => f === maxFreq).map(([n]) => n)
            : []

        return {
            count: nums.length,
            sum,
            mean,
            median,
            mode: modes.length ? modes.join(', ') : 'None',
            min: nums[0],
            max: nums[nums.length - 1],
            range: nums[nums.length - 1] - nums[0],
            stdDev
        }
    }, [input])

    return (
        <ToolLayout title="Statistics Calculator" description="Compute Mean, Median, Mode, and more.">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Input */}
                <div className="flex flex-col gap-4">
                    <div className="bg-card p-6 rounded-3xl shadow-lg border border-border h-full flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <label className="font-bold text-muted-foreground flex items-center gap-2">
                                <Sigma className="w-5 h-5 text-primary" /> Data Set
                            </label>
                            <button onClick={() => setInput('')} className="text-muted-foreground hover:text-red-500">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <textarea
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            placeholder="Enter numbers separated by spaces or commas...&#10;Example: 10, 20, 30, 45, 12"
                            className="flex-1 w-full p-4 bg-secondary rounded-xl resize-none outline-none font-mono text-sm"
                        />
                        <div className="mt-4 text-xs font-bold text-muted-foreground text-right">
                            {stats ? stats.count : 0} Valid Numbers
                        </div>
                    </div>
                </div>

                {/* Output */}
                <div className="space-y-4">
                    {stats ? (
                        <>
                            <StatCard label="Mean (Average)" value={stats.mean.toFixed(4)} color="blue" />
                            <StatCard label="Median" value={stats.median} color="purple" />
                            <StatCard label="Mode" value={stats.mode} color="pink" />
                            <div className="grid grid-cols-2 gap-4">
                                <StatCard label="Min" value={stats.min} color="slate" />
                                <StatCard label="Max" value={stats.max} color="slate" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <StatCard label="Range" value={stats.range} color="orange" />
                                <StatCard label="Sum" value={stats.sum} color="green" />
                            </div>
                            <StatCard label="Standard Deviation" value={stats.stdDev.toFixed(4)} color="orange" />
                        </>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8 border-2 border-dashed border-border rounded-3xl">
                            <BarChart className="w-12 h-12 mb-4 opacity-50" />
                            <p>Enter data to calculate stats</p>
                        </div>
                    )}
                </div>

            </div>
        </ToolLayout>
    )
}

const ACCENTS = {
    blue: 'border-l-blue-500',
    purple: 'border-l-purple-500',
    pink: 'border-l-pink-500',
    slate: 'border-l-slate-400',
    orange: 'border-l-orange-500',
    green: 'border-l-green-500',
}

function StatCard({ label, value, color }) {
    return (
        <div className={`bg-card p-6 rounded-2xl shadow-sm border border-border flex justify-between items-center border-l-4 ${ACCENTS[color] || ACCENTS.blue}`}>
            <span className="font-bold text-muted-foreground">{label}</span>
            <span className="font-mono font-black text-2xl text-foreground break-all text-right">{value}</span>
        </div>
    )
}
