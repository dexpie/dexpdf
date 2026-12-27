import React, { useState, useCallback, useEffect } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Copy, RefreshCw } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { useCopied } from '../hooks/useCopied'

export default function UuidGeneratorTool() {
    const [count, setCount] = useState(1)
    const [uuids, setUuids] = useState([])
    const [hyphens, setHyphens] = useState(true)
    const [uppercase, setUppercase] = useState(false)
    const { copied, copy } = useCopied()

    const generate = useCallback(() => {
        const newUuids = []
        for (let i = 0; i < count; i++) {
            let id = uuidv4()
            if (!hyphens) id = id.replace(/-/g, '')
            if (uppercase) id = id.toUpperCase()
            newUuids.push(id)
        }
        setUuids(newUuids)
    }, [count, hyphens, uppercase])

    useEffect(() => {
        generate()
    }, [generate])

    const copyAll = () => copy(uuids.join('\n'))

    return (
        <ToolLayout title="UUID Generator" description="Generate bulk Version 4 UUIDs.">
            <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-8">
                {/* Controls */}
                <div className="w-full md:w-80 space-y-6">
                    <div className="bg-card p-6 rounded-3xl shadow-lg border border-border space-y-6">
                        <div>
                            <label className="text-xs font-bold text-muted-foreground uppercase mb-2 block">Quantity: {count}</label>
                            <input
                                type="range" min="1" max="100"
                                value={count}
                                onChange={e => setCount(parseInt(e.target.value))}
                                className="w-full accent-primary"
                            />
                        </div>

                        <div className="space-y-3">
                            <label className="flex items-center gap-3 p-3 bg-secondary rounded-xl cursor-pointer hover:bg-secondary transition-colors">
                                <input
                                    type="checkbox"
                                    checked={hyphens}
                                    onChange={e => setHyphens(e.target.checked)}
                                    className="w-5 h-5 rounded text-primary focus:ring-ring"
                                />
                                <span className="font-bold text-foreground text-sm">Hyphens</span>
                            </label>

                            <label className="flex items-center gap-3 p-3 bg-secondary rounded-xl cursor-pointer hover:bg-secondary transition-colors">
                                <input
                                    type="checkbox"
                                    checked={uppercase}
                                    onChange={e => setUppercase(e.target.checked)}
                                    className="w-5 h-5 rounded text-primary focus:ring-ring"
                                />
                                <span className="font-bold text-foreground text-sm">UPPERCASE</span>
                            </label>
                        </div>

                        <button
                            onClick={() => generate()}
                            className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold flex justify-center items-center gap-2 hover:opacity-90"
                        >
                            <RefreshCw className="w-4 h-4" /> Regenerate
                        </button>
                    </div>
                </div>

                {/* Output */}
                <div className="flex-1 flex flex-col bg-card rounded-3xl shadow-lg border border-border overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-4 bg-gradient-to-b from-card via-card to-transparent w-full flex justify-end z-10">
                        <button
                            onClick={copyAll}
                            disabled={uuids.length === 0}
                            className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg font-bold text-sm hover:bg-primary/15 disabled:opacity-50"
                        >
                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied!' : 'Copy All'}
                        </button>
                    </div>
                    <div className="p-6 pt-16 h-[500px] overflow-y-auto space-y-2 font-mono text-muted-foreground">
                        {uuids.map((id, idx) => (
                            <button
                                key={idx}
                                onClick={() => copy(id)}
                                title="Click to copy this UUID"
                                className="w-full flex gap-4 items-center group pb-2 border-b border-border last:border-0 hover:bg-secondary p-2 rounded-lg text-left"
                            >
                                <span className="text-muted-foreground text-xs w-6 text-right select-none">{idx + 1}</span>
                                <span className="flex-1 break-all">{id}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </ToolLayout>
    )
}
