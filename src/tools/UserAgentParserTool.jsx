import React, { useState, useEffect, useMemo } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Copy, Globe, RotateCcw, Smartphone, Cpu, Box } from 'lucide-react'
import { UAParser } from 'ua-parser-js'
import { useCopied } from '../hooks/useCopied'

export default function UserAgentParserTool() {
    const [ua, setUa] = useState('')
    const [myUa, setMyUa] = useState('')
    const { copied, copy } = useCopied()

    useEffect(() => {
        const current = navigator.userAgent
        setMyUa(current)
        setUa(current)
    }, [])

    const result = useMemo(() => (
        ua.trim() ? new UAParser(ua).getResult() : null
    ), [ua])

    return (
        <ToolLayout title="User Agent Parser" description="Identify browser, OS, and device details.">
            <div className="max-w-4xl mx-auto space-y-8">

                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <label className="text-sm font-bold text-muted-foreground uppercase">User Agent String</label>
                        <div className="flex gap-2">
                            {ua !== myUa && (
                                <button onClick={() => setUa(myUa)} className="flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
                                    <RotateCcw className="w-3.5 h-3.5" /> Use my user agent
                                </button>
                            )}
                            <button onClick={() => copy(ua)} disabled={!ua} aria-label={copied ? 'User agent copied' : 'Copy user agent'} className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground disabled:opacity-40">
                                {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />} {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                    </div>
                    <textarea
                        value={ua}
                        onChange={e => setUa(e.target.value)}
                        className="w-full p-4 bg-secondary border border-border rounded-xl outline-none focus:ring-2 ring-primary font-mono text-sm h-24 resize-none text-foreground"
                        placeholder="Mozilla/5.0..."
                        spellCheck={false}
                    />
                </div>

                {result && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                        <div className="bg-card p-6 rounded-2xl shadow-md border-l-4 border-primary">
                            <div className="flex items-center gap-3 mb-4">
                                <Globe className="w-6 h-6 text-primary" />
                                <h3 className="font-bold text-lg text-foreground">Browser</h3>
                            </div>
                            <div className="space-y-2">
                                <InfoRow label="Name" value={result.browser.name} />
                                <InfoRow label="Version" value={result.browser.version} />
                                <InfoRow label="Engine" value={result.engine.name} />
                            </div>
                        </div>

                        <div className="bg-card p-6 rounded-2xl shadow-md border-l-4 border-purple-500">
                            <div className="flex items-center gap-3 mb-4">
                                <Box className="w-6 h-6 text-purple-500" />
                                <h3 className="font-bold text-lg text-foreground">Operating System</h3>
                            </div>
                            <div className="space-y-2">
                                <InfoRow label="Name" value={result.os.name} />
                                <InfoRow label="Version" value={result.os.version} />
                            </div>
                        </div>

                        <div className="bg-card p-6 rounded-2xl shadow-md border-l-4 border-green-500">
                            <div className="flex items-center gap-3 mb-4">
                                <Smartphone className="w-6 h-6 text-green-500" />
                                <h3 className="font-bold text-lg text-foreground">Device</h3>
                            </div>
                            <div className="space-y-2">
                                <InfoRow label="Type" value={result.device.type || 'Desktop'} />
                                <InfoRow label="Vendor" value={result.device.vendor} />
                                <InfoRow label="Model" value={result.device.model} />
                            </div>
                        </div>

                        <div className="bg-card p-6 rounded-2xl shadow-md border-l-4 border-orange-500">
                            <div className="flex items-center gap-3 mb-4">
                                <Cpu className="w-6 h-6 text-orange-500" />
                                <h3 className="font-bold text-lg text-foreground">CPU</h3>
                            </div>
                            <div className="space-y-2">
                                <InfoRow label="Architecture" value={result.cpu.architecture} />
                            </div>
                        </div>

                    </div>
                )}

            </div>
        </ToolLayout>
    )
}

function InfoRow({ label, value }) {
    return (
        <div className="flex justify-between border-b border-border last:border-0 pb-1">
            <span className="text-sm text-muted-foreground font-bold">{label}</span>
            <span className="text-sm text-foreground font-semibold">{value || 'N/A'}</span>
        </div>
    )
}
