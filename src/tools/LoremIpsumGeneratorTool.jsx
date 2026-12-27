import React, { useState, useCallback, useEffect } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Copy, RefreshCw } from 'lucide-react'
import { LoremIpsum } from 'lorem-ipsum'
import { useCopied } from '../hooks/useCopied'

const clampCount = (value) => {
    const n = Number(value)
    if (!Number.isFinite(n)) return 1
    return Math.min(100, Math.max(1, Math.floor(n)))
}

export default function LoremIpsumGeneratorTool() {
    const [count, setCount] = useState(3)
    const [unit, setUnit] = useState('paragraphs') // paragraphs, sentences, words
    const [text, setText] = useState('')
    const { copied, copy } = useCopied()

    const generate = useCallback(() => {
        const lorem = new LoremIpsum({
            sentencesPerParagraph: { max: 8, min: 4 },
            wordsPerSentence: { max: 16, min: 4 }
        })

        const safeCount = clampCount(count)
        let res = ''
        if (unit === 'paragraphs') res = lorem.generateParagraphs(safeCount)
        if (unit === 'sentences') res = lorem.generateSentences(safeCount)
        if (unit === 'words') res = lorem.generateWords(safeCount)

        setText(res)
    }, [count, unit])

    useEffect(() => {
        generate()
    }, [generate])

    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0

    return (
        <ToolLayout title="Lorem Ipsum" description="Generate dummy text for your designs.">
            <div className="max-w-4xl mx-auto space-y-8">

                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-wrap gap-4 items-end">
                    <div className="space-y-1 flex-1">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Count (1–100)</label>
                        <input
                            type="number" min="1" max="100" value={count} onChange={e => setCount(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full p-3 bg-secondary rounded-xl font-bold border border-border"
                        />
                    </div>
                    <div className="space-y-1 flex-1">
                        <label className="text-xs font-bold text-muted-foreground uppercase">Unit</label>
                        <select
                            value={unit} onChange={e => setUnit(e.target.value)}
                            className="w-full p-3 bg-secondary rounded-xl font-bold border border-border outline-none"
                        >
                            <option value="paragraphs">Paragraphs</option>
                            <option value="sentences">Sentences</option>
                            <option value="words">Words</option>
                        </select>
                    </div>
                    <button
                        onClick={generate}
                        className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 active:scale-95 transition-all flex items-center gap-2"
                    >
                        <RefreshCw className="w-5 h-5" /> Generate
                    </button>
                    <button
                        onClick={() => copy(text)}
                        disabled={!text}
                        aria-live="polite"
                        className="px-6 py-3 bg-secondary text-muted-foreground rounded-xl font-bold hover:text-foreground transition-colors flex items-center gap-2 disabled:opacity-50"
                    >
                        {copied ? <Check className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5" />} {copied ? 'Copied!' : 'Copy'}
                    </button>
                </div>

                <div className="bg-card p-8 rounded-3xl shadow-lg border border-border min-h-[300px]">
                    <div className="prose max-w-none text-muted-foreground leading-relaxed whitespace-pre-line font-serif text-lg">
                        {text}
                    </div>
                    <p className="mt-6 text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        {wordCount} words · {text.length} characters
                    </p>
                </div>

            </div>
        </ToolLayout>
    )
}
