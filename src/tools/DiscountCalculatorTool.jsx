import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Tag } from 'lucide-react'

const fmtMoney = (n) => (Number.isFinite(n) ? n : 0).toLocaleString(undefined, { maximumFractionDigits: 2 })

export default function DiscountCalculatorTool() {
    const [price, setPrice] = useState(100)
    const [discount, setDiscount] = useState(25) // percentage

    const safePrice = Math.max(0, Number(price) || 0)
    const safeDiscount = Math.min(100, Math.max(0, Number(discount) || 0))
    const saved = safePrice * (safeDiscount / 100)
    const final = safePrice - saved

    return (
        <ToolLayout title="Discount Calculator" description="Calculate sale price and savings.">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">

                <div className="bg-card p-8 rounded-3xl shadow-lg border border-border space-y-6">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Original Price ($)</label>
                        <input
                            type="number" min="0" value={price} onChange={e => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full text-3xl font-bold p-4 bg-secondary rounded-xl outline-none focus:ring-2 ring-primary text-foreground"
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Discount (%)</label>
                        <div className="flex items-center gap-4">
                            <input
                                type="range" min="0" max="100" value={safeDiscount} onChange={e => setDiscount(Number(e.target.value))}
                                className="flex-1 h-3 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                            <input
                                type="number" min="0" max="100" value={discount} onChange={e => setDiscount(e.target.value === '' ? '' : Number(e.target.value))}
                                className="w-20 text-center font-bold p-2 bg-secondary rounded-lg outline-none ring-1 ring-border"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-4">
                        {[10, 20, 25, 30, 50, 75].map(d => (
                            <button
                                key={d} onClick={() => setDiscount(d)}
                                className={`px-4 py-2 rounded-lg font-bold text-sm ${safeDiscount === d ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'}`}
                            >
                                {d}%
                            </button>
                        ))}
                    </div>
                </div>

                <div className="bg-orange-500 rounded-3xl shadow-xl p-8 text-white flex flex-col justify-center gap-8 relative overflow-hidden">
                    <Tag className="absolute w-64 h-64 text-orange-400/20 -right-12 -bottom-12 rotate-[-15deg]" />

                    <div className="relative z-10">
                        <div className="text-orange-100 font-bold uppercase text-sm mb-1">Final Price</div>
                        <div className="text-6xl font-black tracking-tighter break-all">
                            ${fmtMoney(final)}
                        </div>
                    </div>

                    <div className="relative z-10 p-4 bg-black/10 rounded-xl">
                        <div className="text-orange-100 font-bold uppercase text-xs mb-1">You Save</div>
                        <div className="text-3xl font-bold text-white">
                            ${fmtMoney(saved)}
                        </div>
                    </div>
                </div>

            </div>
        </ToolLayout>
    )
}
