import React, { useState, useMemo } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { calculateSubnetMask } from 'ip-subnet-calculator'

const IPV4_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/

export default function SubnetCalculatorTool() {
    const [ip, setIp] = useState('192.168.1.1')
    const [cidr, setCidr] = useState(24)

    const { result, error } = useMemo(() => {
        const trimmedIp = ip.trim()
        if (!trimmedIp) return { result: null, error: 'Enter an IPv4 address.' }
        if (!IPV4_RE.test(trimmedIp)) return { result: null, error: `\u201C${trimmedIp}\u201D is not a valid IPv4 address.` }
        const cidrNum = Number(cidr)
        if (!Number.isInteger(cidrNum) || cidrNum < 0 || cidrNum > 32) {
            return { result: null, error: 'CIDR prefix must be a whole number between 0 and 32.' }
        }
        try {
            return { result: calculateSubnetMask(trimmedIp, cidrNum), error: null }
        } catch {
            return { result: null, error: 'Could not calculate this subnet. Check the IP and CIDR values.' }
        }
    }, [ip, cidr])

    return (
        <ToolLayout title="Subnet Calculator" description="Calculate CIDR, subnet masks, and IP ranges.">
            <div className="max-w-4xl mx-auto space-y-8">

                <div className="bg-card p-8 rounded-3xl shadow-lg border border-border flex flex-col md:flex-row gap-6 items-end">
                    <div className="flex-1 w-full space-y-2">
                        <label className="text-xs font-bold text-muted-foreground uppercase">IP Address</label>
                        <input
                            value={ip} onChange={e => setIp(e.target.value)}
                            className="w-full text-2xl font-mono font-bold p-4 bg-secondary rounded-xl outline-none focus:ring-2 ring-primary text-foreground"
                            placeholder="192.168.0.1"
                        />
                    </div>
                    <div className="w-full md:w-32 space-y-2">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Mask (/{cidr === '' ? '?' : cidr})</label>
                        <input
                            type="number" min="0" max="32" value={cidr} onChange={e => setCidr(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full text-2xl font-mono font-bold p-4 bg-secondary rounded-xl outline-none focus:ring-2 ring-primary text-foreground text-center"
                        />
                        <input
                            type="range" min="0" max="32" value={Number.isFinite(Number(cidr)) ? Number(cidr) : 24} onChange={e => setCidr(Number(e.target.value))}
                            aria-label="CIDR prefix slider"
                            className="w-full accent-primary"
                        />
                    </div>
                </div>

                {error && (
                    <div role="alert" className="p-4 bg-destructive/10 text-destructive rounded-xl font-bold text-center">
                        {error}
                    </div>
                )}

                {result && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <ResultCard label="Network Address" value={result.ipLowStr} />
                        <ResultCard label="Broadcast Address" value={result.ipHighStr} />
                        <ResultCard label="Subnet Mask" value={result.prefixMaskStr} />
                        <ResultCard label="Inverted Mask" value={result.invertedMaskStr} />
                        <ResultCard label="Total Hosts" value={(result.ipHigh - result.ipLow + 1).toLocaleString()} />
                        <ResultCard label="Usable Hosts" value={Math.max(0, result.ipHigh - result.ipLow - 1).toLocaleString()} />
                    </div>
                )}

            </div>
        </ToolLayout>
    )
}

function ResultCard({ label, value }) {
    return (
        <div className="bg-card p-6 rounded-2xl shadow-sm border border-border flex justify-between items-center">
            <span className="font-bold text-muted-foreground">{label}</span>
            <span className="font-mono font-bold text-lg text-primary">{value}</span>
        </div>
    )
}
