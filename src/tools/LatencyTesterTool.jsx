import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Activity, Signal, Globe } from 'lucide-react'

const TARGETS = [
    { name: 'Google (US)', url: 'https://www.google.com' },
    { name: 'Cloudflare (Global)', url: 'https://www.cloudflare.com' },
    { name: 'Amazon (US)', url: 'https://www.amazon.com' },
    { name: 'Baidu (CN)', url: 'https://www.baidu.com' },
    { name: 'BBC (UK)', url: 'https://www.bbc.co.uk' },
]

async function probeOnce(url) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    const start = performance.now()
    try {
        // no-cors allows timing opaque responses without CORS errors.
        await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: controller.signal })
        return performance.now() - start
    } finally {
        clearTimeout(timeout)
    }
}

const median = (values) => {
    const sorted = [...values].sort((a, b) => a - b)
    const mid = Math.floor(sorted.length / 2)
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export default function LatencyTesterTool() {
    const [results, setResults] = useState({})
    const [testing, setTesting] = useState(false)

    const runTest = async () => {
        setTesting(true)
        setResults(Object.fromEntries(TARGETS.map(t => [t.name, 'Running...'])))

        // Three probes per target (median reported); targets run in parallel.
        await Promise.all(TARGETS.map(async (target) => {
            const samples = []
            for (let i = 0; i < 3; i += 1) {
                try {
                    samples.push(await probeOnce(target.url))
                } catch {
                    // Probe failed; other samples may still succeed.
                }
            }
            setResults(prev => ({
                ...prev,
                [target.name]: samples.length ? Math.round(median(samples)) : 'Error',
            }))
        }))
        setTesting(false)
    }

    return (
        <ToolLayout title="Latency Tester" description="Measure HTTP latency to global servers.">
            <div className="max-w-2xl mx-auto flex flex-col gap-8">
                <button
                    onClick={runTest}
                    disabled={testing}
                    className="w-full py-4 bg-primary text-primary-foreground rounded-2xl font-bold text-xl hover:bg-primary/90 disabled:opacity-50 transition-all shadow-lg active:scale-95 flex justify-center items-center gap-2"
                >
                    <span className="flex items-end gap-1" aria-hidden="true"><span className="dex-bounce-dot bg-current" /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.15s' }} /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.3s' }} /></span>
                    {testing ? 'Testing...' : 'Start Latency Test'}
                </button>

                <div className="grid gap-4">
                    {TARGETS.map(target => (
                        <div key={target.name} className="bg-card p-4 rounded-xl shadow-sm border border-border flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-2 bg-secondary rounded-lg text-muted-foreground">
                                    <Globe className="w-5 h-5" />
                                </div>
                                <span className="font-bold text-foreground">{target.name}</span>
                            </div>

                            <div className="font-mono font-bold">
                                {results[target.name] === undefined ? (
                                    <span className="text-muted-foreground">-</span>
                                ) : results[target.name] === 'Running...' ? (
                                    <span className="text-primary animate-pulse">Pinging...</span>
                                ) : results[target.name] === 'Error' ? (
                                    <span className="text-red-500">Failed</span>
                                ) : (
                                    <span className={`
                                        ${results[target.name] < 100 ? 'text-green-500' : ''}
                                        ${results[target.name] >= 100 && results[target.name] < 300 ? 'text-orange-500' : ''}
                                        ${results[target.name] >= 300 ? 'text-red-500' : ''}
                                    `}>
                                        {results[target.name]}ms
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="text-center text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                    Median of 3 HTTPS requests per target (first response byte, including
                    connection setup). This is browser-measured HTTP latency — not ICMP
                    ping — so values depend on your network, DNS, and each server.
                </div>
            </div>
        </ToolLayout>
    )
}
