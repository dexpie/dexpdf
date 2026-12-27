import React, { useState, useMemo } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { AlertTriangle } from 'lucide-react'

export default function RegexTesterTool() {
    const [regexStr, setRegexStr] = useState('([A-Z])\\w+')
    const [flags, setFlags] = useState('gm')
    const [testString, setTestString] = useState('Welcome to DexPDF Tools 2024. This is a Regex Test.')

    const { parts, error, matchCount, matches } = useMemo(() => {
        try {
            if (!regexStr) return { parts: [{ text: testString, match: false }], error: null, matchCount: 0, matches: [] }

            let lastIndex = 0
            const resultParts = []
            const matchDetails = []
            let match
            let count = 0

            // If global flag is not set, existing looping method might fail or loop infinitely if not handled
            // Force global for highlighting logic if user didn't set it? 
            // Better: use matchAll if present, or manually loop if global.
            // If not global, only one match.

            const globalRegex = new RegExp(regexStr, flags.includes('g') ? flags : flags + 'g')

            while ((match = globalRegex.exec(testString)) !== null) {
                // Add non-match text before
                if (match.index > lastIndex) {
                    resultParts.push({ text: testString.slice(lastIndex, match.index), match: false })
                }

                // Add match
                resultParts.push({ text: match[0], match: true })
                matchDetails.push({
                    text: match[0],
                    index: match.index,
                    groups: match.slice(1),
                })
                lastIndex = globalRegex.lastIndex
                count++

                // Warning: Prevent infinite loop on zero-length matches
                if (match.index === globalRegex.lastIndex) {
                    globalRegex.lastIndex++
                }
            }

            // Add remaining text
            if (lastIndex < testString.length) {
                resultParts.push({ text: testString.slice(lastIndex), match: false })
            }

            return { parts: resultParts, error: null, matchCount: count, matches: matchDetails }
        } catch (e) {
            return { parts: [{ text: testString, match: false }], error: e.message, matchCount: 0, matches: [] }
        }
    }, [regexStr, flags, testString])

    const toggleFlag = (f) => {
        setFlags(prev => prev.includes(f) ? prev.replace(f, '') : prev + f)
    }

    return (
        <ToolLayout title="Regex Tester" description="Test and debug regular expressions.">
            <div className="max-w-4xl mx-auto space-y-6">

                {/* Regex Input Bar */}
                <div className="bg-card p-2 rounded-2xl shadow-lg border border-border flex items-center gap-2">
                    <div className="pl-4 font-mono font-bold text-muted-foreground text-lg">/</div>
                    <input
                        value={regexStr}
                        onChange={e => setRegexStr(e.target.value)}
                        placeholder="regex..."
                        className={`flex-1 p-2 outline-none font-mono text-lg font-medium ${error ? 'text-red-500' : 'text-foreground'}`}
                    />
                    <div className="font-mono font-bold text-muted-foreground text-lg">/</div>
                    <input
                        value={flags}
                        onChange={e => setFlags(e.target.value)}
                        placeholder="gims"
                        className="w-20 p-2 outline-none font-mono text-muted-foreground bg-secondary rounded-lg text-sm text-center"
                    />
                </div>

                {/* Flags Toggles */}
                <div className="flex gap-2 justify-center">
                    {['g', 'i', 'm', 's', 'u', 'y'].map(f => (
                        <button
                            key={f}
                            onClick={() => toggleFlag(f)}
                            className={`px-3 py-1 rounded-lg font-mono text-xs font-bold border transition-colors ${flags.includes(f) ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-card border-border text-muted-foreground hover:border-[hsl(var(--hairline)/0.4)]'
                                }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>

                {error && (
                    <div className="bg-destructive/10 text-red-600 p-4 rounded-xl flex items-center gap-3 border border-red-100">
                        <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                        <span className="font-mono text-sm">{error}</span>
                    </div>
                )}

                {/* Test String Input/Output */}
                <div className="bg-card rounded-3xl shadow-xl border border-border overflow-hidden min-h-[400px] flex flex-col">
                    <div className="bg-secondary p-4 border-b border-border flex justify-between items-center">
                        <h3 className="font-bold text-muted-foreground flex items-center gap-2">
                            Test String
                        </h3>
                        <div className="text-xs font-bold text-muted-foreground uppercase">
                            {matchCount} Match{matchCount !== 1 && 'es'}
                        </div>
                    </div>

                    <div className="relative flex-1">
                        {/* Editor Layer */}
                        <textarea
                            value={testString}
                            onChange={e => setTestString(e.target.value)}
                            className="absolute inset-0 w-full h-full p-6 font-mono text-sm leading-normal bg-transparent text-transparent z-10 caret-foreground resize-none outline-none selection:bg-primary/30"
                            spellCheck={false}
                        />

                        {/* Highlight Layer */}
                        <div aria-hidden="true" className="absolute inset-0 w-full h-full p-6 font-mono text-sm leading-normal pointer-events-none whitespace-pre-wrap break-words text-muted-foreground z-0">
                            {parts.map((p, i) => (
                                <span
                                    key={i}
                                    className={`${p.match ? 'bg-yellow-300 text-foreground rounded font-bold box-decoration-clone' : ''}`}
                                >
                                    {p.text}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Match details */}
                {matches.length > 0 && (
                    <div className="bg-card rounded-3xl shadow-xl border border-border p-6">
                        <h3 className="font-bold text-muted-foreground mb-4">Matches</h3>
                        <ol className="space-y-2 max-h-64 overflow-auto">
                            {matches.map((m, idx) => (
                                <li key={idx} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-sm bg-secondary rounded-xl px-4 py-2">
                                    <span className="font-bold text-primary">#{idx + 1}</span>
                                    <span className="break-all text-foreground">&quot;{m.text}&quot;</span>
                                    <span className="text-xs font-bold text-muted-foreground">index {m.index}</span>
                                    {m.groups.length > 0 && (
                                        <span className="text-xs text-muted-foreground">
                                            groups: {m.groups.map((g, gi) => (
                                                <span key={gi} className="ml-1 bg-card border border-border rounded px-1.5 py-0.5">
                                                    {gi + 1}: {g === undefined ? '∅' : `"${g}"`}
                                                </span>
                                            ))}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ol>
                    </div>
                )}

            </div>
        </ToolLayout>
    )
}
