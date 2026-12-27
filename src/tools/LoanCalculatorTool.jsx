import React, { useState, useMemo } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { DollarSign, PieChart as PieIcon } from 'lucide-react'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Pie } from 'react-chartjs-2'

ChartJS.register(ArcElement, Tooltip, Legend)

export default function LoanCalculatorTool() {
    const [amount, setAmount] = useState(250000)
    const [rate, setRate] = useState(5.5)
    const [term, setTerm] = useState(30)

    const safeAmount = Math.max(0, Number(amount) || 0)
    const safeRate = Math.max(0, Number(rate) || 0)
    const safeTerm = Math.max(0, Number(term) || 0)

    const { monthly, totalPayment, totalInterest } = useMemo(() => {
        const payments = Math.round(safeTerm * 12)
        if (safeAmount <= 0 || payments <= 0) {
            return { monthly: 0, totalPayment: 0, totalInterest: 0 }
        }
        const monthlyRate = safeRate / 100 / 12
        let monthlyPayment
        if (monthlyRate === 0) {
            monthlyPayment = safeAmount / payments
        } else {
            const x = Math.pow(1 + monthlyRate, payments)
            monthlyPayment = (safeAmount * x * monthlyRate) / (x - 1)
        }
        if (!Number.isFinite(monthlyPayment)) {
            return { monthly: 0, totalPayment: 0, totalInterest: 0 }
        }
        const total = monthlyPayment * payments
        return { monthly: monthlyPayment, totalPayment: total, totalInterest: Math.max(0, total - safeAmount) }
    }, [safeAmount, safeRate, safeTerm])

    const data = {
        labels: ['Principal', 'Interest'],
        datasets: [
            {
                data: [safeAmount, totalInterest],
                backgroundColor: ['#3b82f6', '#ef4444'],
                borderWidth: 1,
            },
        ],
    }

    return (
        <ToolLayout title="Loan Calculator" description="Calculate mortgage or auto loan payments.">
            <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">

                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-col gap-6">
                    <Input label="Loan Amount ($)" value={amount} onChange={setAmount} min="0" />
                    <Input label="Interest Rate (%)" value={rate} onChange={setRate} step="0.1" min="0" />
                    <Input label="Loan Term (Years)" value={term} onChange={setTerm} min="0" />

                    <div className="mt-8 p-6 bg-slate-900 rounded-2xl text-white">
                        <div className="text-muted-foreground text-sm font-bold uppercase mb-1">Monthly Payment</div>
                        <div className="text-4xl font-black font-mono text-green-400">
                            ${monthly.toFixed(2)}
                        </div>
                    </div>
                </div>

                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-col items-center justify-center">
                    <div className="w-64 h-64">
                        <Pie data={data} />
                    </div>
                    <div className="mt-8 w-full space-y-2">
                        <div className="flex justify-between font-bold text-muted-foreground border-b border-border pb-2">
                            <span>Total Principal</span>
                            <span>${safeAmount.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between font-bold text-red-500 border-b border-border pb-2">
                            <span>Total Interest</span>
                            <span>${totalInterest.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between font-black text-foreground pt-2 text-lg">
                            <span>Total Cost</span>
                            <span>${totalPayment.toFixed(2)}</span>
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
