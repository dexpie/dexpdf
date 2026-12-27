import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Tag, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

// Escape user text for HTML attribute values and element text so quotes or
// markup in a title/description cannot break the generated snippet.
const escapeAttr = (v) => String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const escapeText = (v) => String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

export default function MetaTagGeneratorTool() {
    const [data, setData] = useState({
        title: 'DexPDF - Ultimate Tools',
        description: 'Free online PDF tools and utilities for developers.',
        keywords: 'pdf, tools, online, free, developer',
        author: 'DexPIE',
        robots: 'index, follow',
        themeColor: '#4f46e5',
        url: '',
        image: ''
    })
    const { copied, copy } = useCopied()

    const generateCode = () => {
        const lines = ['<!-- Standard SEO -->']
        if (data.title.trim()) lines.push(`<title>${escapeText(data.title.trim())}</title>`)
        if (data.description.trim()) lines.push(`<meta name="description" content="${escapeAttr(data.description.trim())}">`)
        if (data.keywords.trim()) lines.push(`<meta name="keywords" content="${escapeAttr(data.keywords.trim())}">`)
        if (data.author.trim()) lines.push(`<meta name="author" content="${escapeAttr(data.author.trim())}">`)
        lines.push(`<meta name="robots" content="${escapeAttr(data.robots)}">`)
        if (/^#[0-9a-f]{6}$/i.test(data.themeColor.trim())) {
            lines.push(`<meta name="theme-color" content="${escapeAttr(data.themeColor.trim())}">`)
        }

        lines.push('', '<!-- Open Graph / Facebook -->', '<meta property="og:type" content="website">')
        if (data.title.trim()) lines.push(`<meta property="og:title" content="${escapeAttr(data.title.trim())}">`)
        if (data.description.trim()) lines.push(`<meta property="og:description" content="${escapeAttr(data.description.trim())}">`)
        if (data.url.trim()) lines.push(`<meta property="og:url" content="${escapeAttr(data.url.trim())}">`)
        if (data.image.trim()) lines.push(`<meta property="og:image" content="${escapeAttr(data.image.trim())}">`)

        lines.push('', '<!-- Twitter -->')
        lines.push(data.image.trim()
            ? '<meta property="twitter:card" content="summary_large_image">'
            : '<meta property="twitter:card" content="summary">')
        if (data.title.trim()) lines.push(`<meta property="twitter:title" content="${escapeAttr(data.title.trim())}">`)
        if (data.description.trim()) lines.push(`<meta property="twitter:description" content="${escapeAttr(data.description.trim())}">`)
        if (data.image.trim()) lines.push(`<meta property="twitter:image" content="${escapeAttr(data.image.trim())}">`)

        return lines.join('\n')
    }

    const code = generateCode()
    const pickerValue = /^#[0-9a-f]{6}$/i.test(data.themeColor.trim()) ? data.themeColor.trim() : '#4f46e5'

    return (
        <ToolLayout title="Meta Tag Generator" description="Create SEO-friendly meta tags for your website.">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Form */}
                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border space-y-4">
                    <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                        <Tag className="w-5 h-5 text-primary" /> Website Details
                    </h3>

                    <Input label="Site Title" value={data.title} onChange={v => setData({ ...data, title: v })} />
                    <Input label="Description" value={data.description} onChange={v => setData({ ...data, description: v })} textarea />
                    <Input label="Keywords (comma separated)" value={data.keywords} onChange={v => setData({ ...data, keywords: v })} />
                    <Input label="Author" value={data.author} onChange={v => setData({ ...data, author: v })} />
                    <Input label="Canonical URL (optional)" value={data.url} onChange={v => setData({ ...data, url: v })} placeholder="https://example.com/page" />
                    <Input label="Social Image URL (optional)" value={data.image} onChange={v => setData({ ...data, image: v })} placeholder="https://example.com/og.jpg" />

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-muted-foreground uppercase">Robots</label>
                            <select
                                value={data.robots}
                                onChange={e => setData({ ...data, robots: e.target.value })}
                                className="w-full p-3 bg-secondary rounded-xl font-bold text-sm outline-none"
                            >
                                <option value="index, follow">Index, Follow</option>
                                <option value="noindex, follow">No Index, Follow</option>
                                <option value="index, nofollow">Index, No Follow</option>
                                <option value="noindex, nofollow">No Index, No Follow</option>
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-muted-foreground uppercase">Theme Color</label>
                            <div className="flex gap-2">
                                <input type="color" value={pickerValue} onChange={e => setData({ ...data, themeColor: e.target.value })} className="h-10 w-10 rounded shadow cursor-pointer" />
                                <input type="text" value={data.themeColor} onChange={e => setData({ ...data, themeColor: e.target.value })} aria-label="Theme color hex" className="flex-1 min-w-0 bg-secondary rounded-xl px-2 text-sm font-bold" />
                            </div>
                            {!/^#[0-9a-f]{6}$/i.test(data.themeColor.trim()) && (
                                <p className="text-xs font-bold text-destructive">Enter a 6-digit hex color like #4f46e5.</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Output */}
                <div className="bg-slate-900 rounded-3xl shadow-xl overflow-hidden flex flex-col h-[500px]">
                    <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
                        <div className="text-muted-foreground font-bold flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500" />
                            <div className="w-3 h-3 rounded-full bg-yellow-500" />
                            <div className="w-3 h-3 rounded-full bg-green-500" />
                            <span className="ml-2 text-xs uppercase tracking-wider">Output HTML</span>
                        </div>
                        <button onClick={() => copy(code)} aria-label={copied ? 'Copied' : 'Copy meta tags'} className="text-muted-foreground hover:text-white flex items-center gap-2">
                            <span className="text-xs font-bold">{copied ? 'COPIED' : 'COPY'}</span> {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                        </button>
                    </div>
                    <div className="flex-1 p-6 overflow-auto">
                        <pre className="text-green-400 font-mono text-sm whitespace-pre-wrap break-all">
                            {code}
                        </pre>
                    </div>
                </div>

            </div>
        </ToolLayout>
    )
}

function Input({ label, value, onChange, textarea, placeholder }) {
    return (
        <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground uppercase">{label}</label>
            {textarea ? (
                <textarea
                    value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
                    className="w-full p-3 bg-secondary border border-border rounded-xl outline-none focus:ring-2 ring-primary font-bold text-foreground text-sm h-24 resize-none"
                />
            ) : (
                <input
                    value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
                    className="w-full p-3 bg-secondary border border-border rounded-xl outline-none focus:ring-2 ring-primary font-bold text-foreground text-sm"
                />
            )}
        </div>
    )
}
