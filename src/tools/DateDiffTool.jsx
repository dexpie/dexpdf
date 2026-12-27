import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Calendar, ArrowRight } from 'lucide-react'
import { differenceInDays, differenceInMonths, differenceInYears, format, isValid } from 'date-fns'

const CARD_STYLES = {
    blue: 'bg-blue-50 border-blue-100 text-blue-700 dark:bg-blue-500/10 dark:border-blue-500/20 dark:text-blue-300',
    purple: 'bg-purple-50 border-purple-100 text-purple-700 dark:bg-purple-500/10 dark:border-purple-500/20 dark:text-purple-300',
    green: 'bg-green-50 border-green-100 text-green-700 dark:bg-green-500/10 dark:border-green-500/20 dark:text-green-300',
}

export default function DateDiffTool() {
    const [start, setStart] = useState(format(new Date(), 'yyyy-MM-dd'))
    const [end, setEnd] = useState(format(new Date(), 'yyyy-MM-dd'))

    const d1 = new Date(start)
    const d2 = new Date(end)
    const valid = isValid(d1) && isValid(d2)

    const diffDays = valid ? differenceInDays(d2, d1) : null
    const diffMonths = valid ? differenceInMonths(d2, d1) : null
    const diffYears = valid ? differenceInYears(d2, d1) : null

    return (
        <ToolLayout title="Date Difference" description="Calculate duration between two dates.">
            <div className="max-w-4xl mx-auto space-y-8">

                <div className="bg-card p-8 rounded-3xl shadow-lg border border-border flex flex-col md:flex-row gap-8 items-center justify-center">
                    <div className="text-center">
                        <label className="text-xs font-bold text-muted-foreground uppercase block mb-2">Start Date</label>
                        <input
                            type="date" value={start} onChange={e => setStart(e.target.value)}
                            className="bg-secondary p-4 rounded-xl font-bold text-lg outline-none focus:ring-2 ring-primary"
                        />
                    </div>

                    <ArrowRight className="text-muted-foreground w-8 h-8 hidden md:block" />

                    <div className="text-center">
                        <label className="text-xs font-bold text-muted-foreground uppercase block mb-2">End Date</label>
                        <input
                            type="date" value={end} onChange={e => setEnd(e.target.value)}
                            className="bg-secondary p-4 rounded-xl font-bold text-lg outline-none focus:ring-2 ring-primary"
                        />
                    </div>
                </div>

                {!valid && (
                    <p className="text-center text-sm font-bold text-destructive">Please pick both a start and an end date.</p>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <DiffCard value={diffDays} label="Days" color="blue" />
                    <DiffCard value={diffMonths} label="Months" color="purple" />
                    <DiffCard value={diffYears} label="Years" color="green" />
                </div>

            </div>
        </ToolLayout>
    )
}

function DiffCard({ value, label, color }) {
    return (
        <div className={`p-8 rounded-3xl border flex flex-col items-center justify-center shadow-sm ${CARD_STYLES[color] || CARD_STYLES.blue}`}>
            <span className="text-5xl font-black mb-2">{value ?? '—'}</span>
            <span className="font-bold uppercase tracking-widest text-xs opacity-70">{label}</span>
        </div>
    )
}
