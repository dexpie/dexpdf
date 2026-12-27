import React, { useMemo, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

const escapeHtml = (unsafe) => unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')

// Decode entities via a detached textarea (RCDATA: markup inside stays text,
// entities are resolved exactly once).
const decodeHtml = (html) => {
    const txt = document.createElement('textarea')
    txt.innerHTML = html
    return txt.value
}

export default function HtmlEntityTool() {
    const [input, setInput] = useState('<div class="test">Hello & Welcome</div>')

    const { escaped, unescaped } = useMemo(() => ({
        escaped: escapeHtml(input),
        unescaped: decodeHtml(input),
    }), [input])

    return (
        <ToolLayout title="HTML Entity Encoder" description="Escape/Unescape HTML characters.">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border">
                    <label className="text-sm font-bold text-muted-foreground uppercase mb-2 block">Input String</label>
                    <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        placeholder="<Tag> & Characters..."
                        className="w-full p-4 bg-secondary border border-border rounded-xl outline-none focus:ring-2 ring-primary font-mono text-sm h-32 resize-none"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <EntityPane
                        title="Escaped (Safe)"
                        value={escaped}
                        headerClass="bg-primary/10 border-primary/20"
                        labelClass="text-primary"
                    />
                    <EntityPane
                        title="Unescaped (Raw)"
                        value={unescaped}
                        headerClass="bg-secondary border-border"
                        labelClass="text-foreground"
                    />
                </div>

            </div>
        </ToolLayout>
    )
}

function EntityPane({ title, value, headerClass, labelClass }) {
    const { copied, copy } = useCopied()
    return (
        <div className="bg-card rounded-3xl shadow-md border border-border overflow-hidden flex flex-col">
            <div className={`p-4 border-b flex justify-between items-center ${headerClass}`}>
                <span className={`font-bold ${labelClass}`}>{title}</span>
                <button
                    onClick={() => copy(value)}
                    disabled={!value}
                    aria-label={copied ? `${title} copied` : `Copy ${title}`}
                    className="text-muted-foreground hover:text-foreground disabled:opacity-40"
                >
                    {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                </button>
            </div>
            <textarea
                value={value}
                readOnly
                className="flex-1 p-4 resize-none outline-none font-mono text-sm text-foreground bg-card h-40"
            />
        </div>
    )
}
