import React, { useState, useEffect } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Copy, ArrowRight } from 'lucide-react'
import slugify from 'slugify'
import { useCopied } from '../hooks/useCopied'

export default function SlugGeneratorTool() {
    const [input, setInput] = useState('Hello World! This is a test string 123.')
    const [slug, setSlug] = useState('')
    const { copied, copy, resetCopied } = useCopied()

    useEffect(() => {
        setSlug(slugify(input, { lower: true, strict: true }))
        resetCopied()
    }, [input, resetCopied])

    return (
        <ToolLayout title="Slug Generator" description="Convert text into SEO-friendly URL slugs.">
            <div className="max-w-4xl mx-auto space-y-8">

                <div className="bg-card p-6 rounded-3xl shadow text-center">
                    <input
                        value={input} onChange={e => setInput(e.target.value)}
                        className="w-full text-center text-3xl font-bold text-foreground outline-none placeholder:text-slate-200"
                        placeholder="Enter text..."
                    />
                </div>

                <div className="flex justify-center">
                    <ArrowRight className="w-8 h-8 text-muted-foreground animate-bounce" />
                </div>

                <div className="bg-primary p-8 rounded-3xl shadow-xl flex flex-col items-center gap-4">
                    <div className="font-mono text-2xl text-primary-foreground font-bold break-all text-center">
                        {slug || '—'}
                    </div>
                    <button
                        onClick={() => copy(slug)}
                        disabled={!slug}
                        className="px-6 py-2 bg-card/20 hover:bg-card/30 text-primary-foreground rounded-full font-bold text-sm transition-colors flex items-center gap-2 disabled:opacity-50"
                    >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied!' : 'Copy Slug'}
                    </button>
                </div>

            </div>
        </ToolLayout>
    )
}
