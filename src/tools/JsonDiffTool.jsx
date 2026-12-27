import React, { useState, useEffect, useMemo } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { CheckCircle2, FileDiff } from 'lucide-react'
import * as Diff from 'diff'

// Deep-sort object keys so semantically equal JSON with different key order
// does not produce false diffs.
function sortKeysDeep(value) {
    if (Array.isArray(value)) return value.map(sortKeysDeep)
    if (value && typeof value === 'object') {
        return Object.fromEntries(
            Object.keys(value).sort().map(key => [key, sortKeysDeep(value[key])])
        )
    }
    return value
}

function parseSide(text, label) {
    if (!text.trim()) return {}
    try {
        return JSON.parse(text)
    } catch (e) {
        throw new Error(`${label}: ${e.message}`)
    }
}

export default function JsonDiffTool() {
    const [left, setLeft] = useState('{\n  "name": "DexPDF",\n  "version": 1.0\n}')
    const [right, setRight] = useState('{\n  "name": "DexPDF Pro",\n  "version": 2.0\n}')
    const [diffs, setDiffs] = useState([])
    const [error, setError] = useState(null)

    useEffect(() => {
        try {
            const lStr = JSON.stringify(sortKeysDeep(parseSide(left, 'Original JSON')), null, 2)
            const rStr = JSON.stringify(sortKeysDeep(parseSide(right, 'New JSON')), null, 2)
            setDiffs(Diff.diffLines(lStr, rStr))
            setError(null)
        } catch (e) {
            setError(e.message)
            setDiffs([])
        }
    }, [left, right])

    const counts = useMemo(() => ({
        added: diffs.filter(p => p.added).reduce((n, p) => n + p.value.split('\n').filter(Boolean).length, 0),
        removed: diffs.filter(p => p.removed).reduce((n, p) => n + p.value.split('\n').filter(Boolean).length, 0),
    }), [diffs])

    const identical = !error && diffs.length > 0 && diffs.every(p => !p.added && !p.removed)

    return (
        <ToolLayout title="JSON Diff" description="Compare two JSON objects semantically.">
            <div className="max-w-6xl mx-auto h-[700px] flex flex-col gap-6">

                {/* Inputs */}
                <div className="grid grid-cols-2 gap-4 h-1/3">
                    <div className="flex flex-col bg-card rounded-2xl shadow-sm border border-border">
                        <div className="p-2 border-b text-xs font-bold text-muted-foreground uppercase bg-secondary rounded-t-2xl pl-4">Original JSON</div>
                        <textarea
                            value={left}
                            onChange={e => setLeft(e.target.value)}
                            className="flex-1 w-full p-4 font-mono text-xs resize-none outline-none rounded-b-2xl"
                        />
                    </div>
                    <div className="flex flex-col bg-card rounded-2xl shadow-sm border border-border">
                        <div className="p-2 border-b text-xs font-bold text-muted-foreground uppercase bg-secondary rounded-t-2xl pl-4">New JSON</div>
                        <textarea
                            value={right}
                            onChange={e => setRight(e.target.value)}
                            className="flex-1 w-full p-4 font-mono text-xs resize-none outline-none rounded-b-2xl"
                        />
                    </div>
                </div>

                {/* Output */}
                <div className="flex-1 bg-slate-900 rounded-3xl shadow-xl overflow-hidden flex flex-col border border-slate-800">
                    <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
                        <div className="flex items-center gap-2 font-bold text-muted-foreground">
                            <FileDiff className="w-5 h-5" /> Semantic Difference
                            <span className="text-xs font-bold text-green-400">+{counts.added}</span>
                            <span className="text-xs font-bold text-red-400">−{counts.removed}</span>
                            {identical && (
                                <span className="flex items-center gap-1 text-xs font-bold text-green-400"><CheckCircle2 className="w-4 h-4" /> Identical</span>
                            )}
                        </div>
                        {error && <span className="text-red-400 text-xs font-bold bg-red-900/50 px-3 py-1 rounded-full max-w-[60%] truncate" title={error}>{error}</span>}
                    </div>

                    <div className="flex-1 overflow-auto p-0 font-mono text-sm">
                        {diffs.map((part, i) => {
                            const color = part.added ? 'bg-green-900/30 text-green-400 border-l-4 border-green-500'
                                : part.removed ? 'bg-red-900/30 text-red-400 border-l-4 border-red-500'
                                    : 'text-muted-foreground border-l-4 border-transparent'
                            return (
                                <pre key={i} className={`px-4 py-0.5 whitespace-pre-wrap ${color}`}>
                                    {part.value}
                                </pre>
                            )
                        })}
                    </div>
                </div>

            </div>
        </ToolLayout>
    )
}
