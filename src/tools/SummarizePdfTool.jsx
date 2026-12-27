'use client'
import React, { useState, useEffect } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import { configurePdfWorker } from '../utils/pdfWorker'
import ToolLayout from '../components/common/ToolLayout'
import AiModelSelect from '../components/common/AiModelSelect'
import FileDropZone from '../components/common/FileDropZone'
import ActionButtons from '../components/common/ActionButtons'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, FileText, Sparkles, BrainCircuit, AlignLeft, List, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { getStoredApiKey, setStoredApiKey, generateJSON } from '../services/gemini'

configurePdfWorker()

const STOPWORDS = new Set([
    // English
    'the', 'a', 'an', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'at', 'for', 'with', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'its', 'this', 'that', 'these', 'those', 'there', 'here', 'we', 'you', 'they', 'he', 'she', 'i', 'our', 'their', 'your', 'his', 'her', 'not', 'no', 'yes', 'if', 'then', 'than', 'so', 'such', 'into', 'over', 'under', 'between', 'through', 'during', 'before', 'after', 'above', 'below', 'up', 'down', 'out', 'off', 'again', 'further', 'once', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'can', 'will', 'just', 'should', 'now',
    // Indonesian
    'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'adalah', 'ini', 'itu', 'dengan', 'pada', 'tidak', 'akan', 'lebih', 'juga', 'atau', 'sebagai', 'dalam', 'oleh', 'karena', 'bahwa', 'tersebut', 'para', 'telah', 'sudah', 'belum', 'bisa', 'dapat', 'anda', 'kami', 'kita', 'mereka', 'dia', 'nya', 'saya', 'ada', 'agar', 'supaya', 'ketika', 'saat', 'setelah', 'sebelum', 'antara', 'tentang', 'terhadap', 'melalui', 'selama', 'tanpa', 'hanya', 'sangat', 'paling', 'banyak', 'lain',
])

// Local extractive summarizer: frequency scoring + position bonus +
// MMR-style redundancy penalty. No key, no network.
function extractiveSummary(fullText, maxSentences = 5) {
    const rawSentences = (String(fullText || '').match(/[^.!?\n]+[.!?]+["')\]]*\s*|[^.!?\n]+$/g) || [])
        .map(s => s.trim().replace(/\s+/g, ' '))
        .filter(s => s.split(/\s+/).filter(Boolean).length >= 5)
    if (!rawSentences.length) return null

    const tokenize = (s) => (s.toLowerCase().match(/[a-zà-ÿ]{3,}/g) || []).filter(w => !STOPWORDS.has(w))
    const frequencies = new Map()
    const sentenceWords = rawSentences.map(tokenize)
    sentenceWords.forEach(words => words.forEach(w => frequencies.set(w, (frequencies.get(w) || 0) + 1)))
    const maxFreq = Math.max(1, ...frequencies.values())

    const candidates = rawSentences.map((text, index) => {
        const words = sentenceWords[index]
        const avgFreq = words.length
            ? words.reduce((sum, w) => sum + frequencies.get(w) / maxFreq, 0) / words.length
            : 0
        const positionBonus = index < 3 ? 1.2 : 1
        return { text, index, words: new Set(words), score: avgFreq * positionBonus }
    }).filter(c => c.words.size >= 3)

    if (!candidates.length) return null
    const jaccard = (a, b) => {
        if (!a.size || !b.size) return 0
        let intersection = 0
        a.forEach(w => { if (b.has(w)) intersection++ })
        return intersection / (a.size + b.size - intersection)
    }

    const selected = []
    const pool = [...candidates]
    const target = Math.min(maxSentences, candidates.length)
    while (selected.length < target) {
        let bestIdx = 0
        let bestAdjusted = -Infinity
        pool.forEach((cand, i) => {
            const redundancy = selected.length
                ? Math.max(...selected.map(s => jaccard(cand.words, s.words)))
                : 0
            const adjusted = cand.score - 0.7 * redundancy
            if (adjusted > bestAdjusted) {
                bestAdjusted = adjusted
                bestIdx = i
            }
        })
        selected.push(pool.splice(bestIdx, 1)[0])
    }

    const ordered = selected.sort((a, b) => a.index - b.index).map(s => s.text)
    return { bullets: ordered, paragraph: ordered.join(' '), source: 'local' }
}

// Splits long text into chunks on sentence boundaries for map-reduce calls.
function chunkByChars(text, maxChars = 24000) {
    const sentences = String(text).match(/[^.!?\n]+[.!?]+["')\]]*\s*|[^.!?\n]+\n/g) || [String(text)]
    const chunks = []
    let current = ''
    for (const part of sentences) {
        if (current && (current + part).length > maxChars) {
            chunks.push(current.trim())
            current = part
        } else {
            current += part
        }
        while (current.length > maxChars) {
            chunks.push(current.slice(0, maxChars).trim())
            current = current.slice(maxChars)
        }
    }
    if (current.trim()) chunks.push(current.trim())
    return chunks.filter(Boolean)
}

const ApiKeyModal = ({ onSave, onClose }) => {
    const [input, setInput] = useState('')
    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-card dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-border dark:border-slate-700">
                <div className="text-center mb-6">
                    <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center mx-auto mb-4">
                        <BrainCircuit className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground dark:text-slate-200">Enable AI Summarizer</h3>
                    <p className="text-sm text-muted-foreground dark:text-muted-foreground mt-2">
                        To summarize documents, please enter your free Google Gemini API Key.
                        It stays in this browser tab and requests go straight to Google — never through our servers.
                    </p>
                </div>
                <input
                    type="password"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Enter Gemini API Key"
                    className="w-full p-3 rounded-xl border border-border dark:border-slate-600 bg-secondary dark:bg-slate-900 text-foreground dark:text-slate-200 mb-4 focus:ring-2 ring-indigo-500 outline-none"
                />
                <button
                    onClick={() => { if (input) onSave(input) }}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all"
                >
                    Save & Continue
                </button>
                <div className="mt-4 text-center">
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-xs text-indigo-500 hover:underline">
                        Get a free API Key here
                    </a>
                </div>
            </div>
        </div>
    )
}

export default function SummarizePdfTool() {
    const { t } = useTranslation()
    const [file, setFile] = useState(null)
    const [isProcessing, setIsProcessing] = useState(false)
    const [aiProgress, setAiProgress] = useState('')
    const [summary, setSummary] = useState(null)
    const [mode, setMode] = useState('bullets') // bullets | paragraph
    const [apiKey, setApiKey] = useState('')
    const [showKeyModal, setShowKeyModal] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const key = getStoredApiKey()
        if (key) setApiKey(key)
    }, [])

    const handleSaveKey = (key) => {
        setStoredApiKey(key)
        setApiKey(key)
        setShowKeyModal(false)
    }

    const handleFileChange = (files) => {
        if (files[0]) {
            setFile(files[0])
            setSummary(null)
            setError('')
        }
    }

    // Layout-aware text extraction shared by AI and local summaries.
    const extractPdfText = async () => {
        const buffer = await file.arrayBuffer()
        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
        const maxPages = Math.min(pdf.numPages, 40)
        let fullText = ''
        for (let i = 1; i <= maxPages; i++) {
            const page = await pdf.getPage(i)
            const textContent = await page.getTextContent()
            let pageText = ''
            let lastY = null
            for (const item of textContent.items) {
                if (!item.str) continue
                const y = item.transform?.[5]
                if (lastY !== null && typeof y === 'number' && Math.abs(y - lastY) > 2) pageText += '\n'
                else if (pageText && !pageText.endsWith('\n') && !pageText.endsWith(' ') && !item.str.startsWith(' ')) pageText += ' '
                pageText += item.str
                if (item.hasEOL) pageText += '\n'
                if (typeof y === 'number') lastY = y
            }
            fullText += pageText + '\n'
        }
        return fullText
    }

    const generateLocalSummary = async () => {
        if (!file) return
        setIsProcessing(true)
        setError('')
        try {
            const fullText = await extractPdfText()
            if (!fullText.trim()) throw new Error('No extractable text found. Run OCR first for scanned PDFs.')
            const local = extractiveSummary(fullText)
            if (!local) throw new Error('Not enough readable sentences to summarize locally. Try the AI summary instead.')
            setSummary(local)
        } catch (err) {
            console.error(err)
            setError(err.message || 'Local summary failed for this PDF.')
        } finally {
            setIsProcessing(false)
        }
    }

    const generateSummary = async () => {
        if (!file) return
        if (!apiKey) {
            setShowKeyModal(true)
            return
        }
        setIsProcessing(true)
        setError('')

        try {
            // 1. Extract Text
            const fullText = await extractPdfText()
            if (!fullText.trim()) throw new Error('No extractable text found. Run OCR first for scanned PDFs.')

            // 2. Generate Summary with Gemini (map-reduce over chunks so
            // long documents are covered instead of truncated at 30k chars)
            const chunks = chunkByChars(fullText, 24000)
            const chunkPrompt = (chunk, part, total) => `
            You are an expert analyst. Summarize part ${part} of ${total} of a document.
            
            Text:
            """
            ${chunk}
            """
            
            Output a JSON object with this exact structure:
            {
                "bullets": ["Key point 1", "Key point 2", "Key point 3"]
            }
            Capture only the most important insights from this part.
            `

            try {
                if (chunks.length === 1) {
                    const prompt = `
            You are an expert analyst. Summarize the following document.
            
            Text:
            """
            ${chunks[0]}
            """
            
            Output a JSON object with this exact structure:
            {
                "bullets": ["Key point 1", "Key point 2", "Key point 3", "Key point 4", "Key point 5"],
                "paragraph": "A concise executive summary paragraph of the entire document."
            }
            Make the summary professional and capture the most important insights.
            `
                    setAiProgress('Analyzing Document...')
                    const result = await generateJSON(apiKey, prompt)
                    setSummary({
                        bullets: Array.isArray(result?.bullets) ? result.bullets.filter(Boolean) : [],
                        paragraph: result?.paragraph || '',
                    })
                } else {
                    const merged = []
                    const seen = new Set()
                    for (let ci = 0; ci < chunks.length; ci++) {
                        setAiProgress(`Summarizing part ${ci + 1} of ${chunks.length}...`)
                        const partResult = await generateJSON(apiKey, chunkPrompt(chunks[ci], ci + 1, chunks.length))
                        const partBullets = Array.isArray(partResult?.bullets) ? partResult.bullets : []
                        for (const bullet of partBullets) {
                            const clean = String(bullet || '').trim()
                            const key = clean.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 80)
                            if (clean && !seen.has(key)) {
                                seen.add(key)
                                merged.push(clean)
                            }
                        }
                    }
                    const bullets = merged.slice(0, 12)
                    let paragraph = bullets.join(' ')
                    try {
                        setAiProgress('Writing final summary...')
                        const synth = await generateJSON(apiKey, `
            Write one concise executive summary paragraph (about 150 words) based only on these key points:
            ${bullets.map((b, i) => `${i + 1}. ${b}`).join('\n')}
            Output a JSON object: { "paragraph": "..." }
            `)
                        if (synth?.paragraph?.trim()) paragraph = synth.paragraph.trim()
                    } catch {
                        // Keep the joined-bullets paragraph as fallback.
                    }
                    setSummary({ bullets, paragraph })
                }
            } catch (error) {
                if (error.message?.includes('API Key')) {
                    setShowKeyModal(true)
                    return
                }
                throw error
            }

        } catch (err) {
            console.error(err)
            setError(err.message || 'Failed to summarize this PDF. Check the API key or try another file.')
        } finally {
            setIsProcessing(false)
            setAiProgress('')
        }
    }

    return (
        <ToolLayout title="AI PDF Summarizer" description="Summarize up to the first 40 pages instantly with a local extractive summary (no key needed), or with Gemini using your own API key.">
            <AnimatePresence>
                {showKeyModal && <ApiKeyModal onSave={handleSaveKey} onClose={() => setShowKeyModal(false)} />}
            </AnimatePresence>

            {!summary ? (
                <div className="max-w-4xl mx-auto space-y-8">
                    <FileDropZone
                        onFiles={handleFileChange}
                        accept="application/pdf"
                        hint="Upload PDF to analyze"
                    />

                    {error && <div role="alert" className="flex gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="h-5 w-5 shrink-0" />{error}</div>}

                    {file && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-card dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-border dark:border-slate-700 text-center"
                        >
                            <FileText className="w-12 h-12 text-indigo-500 mx-auto mb-4" />
                            <h3 className="text-lg font-bold text-foreground dark:text-slate-200 mb-1">{file.name}</h3>
                            <p className="text-muted-foreground dark:text-muted-foreground mb-6 text-sm">{(file.size / 1024 / 1024).toFixed(2)} MB</p>

                            <button
                                onClick={generateSummary}
                                disabled={isProcessing}
                                className={`
                                    flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-white transition-all mx-auto
                                    ${isProcessing ? 'bg-slate-400 dark:bg-slate-600 cursor-wait' : 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:scale-105 shadow-lg shadow-indigo-200 dark:shadow-indigo-900/30'}
                                `}
                            >
                                {isProcessing ? (
                                    <><span className="flex items-end gap-1" aria-hidden="true"><span className="dex-bounce-dot bg-current" /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.15s' }} /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.3s' }} /></span> {aiProgress || 'Analyzing Document...'}</>
                                ) : (
                                    <><Sparkles className="w-5 h-5" /> Generate Summary (AI)</>
                                )}
                            </button>

                            <button
                                onClick={generateLocalSummary}
                                disabled={isProcessing}
                                className="mt-3 flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm bg-card dark:bg-slate-800 border border-border text-foreground hover:bg-secondary disabled:opacity-50 mx-auto"
                            >
                                <AlignLeft className="w-4 h-4" /> Instant local summary (no AI key needed)
                            </button>

                            <div className="max-w-xs mx-auto mt-5 text-left">
                                <AiModelSelect />
                            </div>
                        </motion.div>
                    )}
                </div>
            ) : (
                <div className="max-w-4xl mx-auto">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-card dark:bg-slate-800 rounded-3xl shadow-xl overflow-hidden border border-indigo-100 dark:border-slate-700"
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 p-6 border-b border-indigo-100 dark:border-slate-700 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-card dark:bg-slate-800 rounded-xl shadow-sm flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                                    <BrainCircuit className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-foreground dark:text-slate-200">Executive Summary</h2>
                                    <p className="text-xs text-muted-foreground dark:text-muted-foreground font-medium uppercase tracking-wider">{summary.source === 'local' ? 'Instant local summary · no AI key, no server' : 'Generated by DexPDF AI'}</p>
                                </div>
                            </div>
                            <div className="flex bg-card dark:bg-slate-800 rounded-lg p-1 shadow-sm border border-indigo-100 dark:border-slate-700">
                                <button
                                    onClick={() => setMode('bullets')}
                                    className={`p-2 rounded-md transition-all ${mode === 'bullets' ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300' : 'text-muted-foreground hover:text-muted-foreground dark:hover:text-muted-foreground'}`}
                                >
                                    <List className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => setMode('paragraph')}
                                    className={`p-2 rounded-md transition-all ${mode === 'paragraph' ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300' : 'text-muted-foreground hover:text-muted-foreground dark:hover:text-muted-foreground'}`}
                                >
                                    <AlignLeft className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-8 min-h-[300px]">
                            <AnimatePresence mode="wait">
                                {mode === 'bullets' ? (
                                    <motion.ul
                                        key="bullets"
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 10 }}
                                        className="space-y-4"
                                    >
                                        {(summary.bullets || []).map((point, i) => (
                                            <li key={i} className="flex gap-4 items-start group">
                                                <span className="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-bold mt-0.5 shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                                    {i + 1}
                                                </span>
                                                <p className="text-foreground dark:text-muted-foreground leading-relaxed text-lg">{point}</p>
                                            </li>
                                        ))}
                                    </motion.ul>
                                ) : (
                                    <motion.p
                                        key="paragraph"
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 10 }}
                                        className="text-foreground dark:text-muted-foreground leading-loose text-lg whitespace-pre-line"
                                    >
                                        {summary.paragraph}
                                    </motion.p>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Footer / Actions */}
                        <div className="bg-secondary dark:bg-slate-900/50 p-6 border-t border-border dark:border-slate-700 flex justify-between items-center">
                            <button onClick={() => setFile(null)} className="text-muted-foreground hover:text-foreground dark:text-muted-foreground dark:hover:text-slate-200 font-medium text-sm">
                                Analyze Another File
                            </button>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => navigator.clipboard.writeText(mode === 'bullets' ? (summary.bullets || []).join('\n') : (summary.paragraph || ''))}
                                    className="px-4 py-2 bg-card dark:bg-slate-800 border border-border dark:border-slate-700 rounded-lg text-foreground dark:text-muted-foreground font-bold text-sm hover:bg-secondary dark:hover:bg-slate-700 transition-colors"
                                >
                                    Copy Text
                                </button>
                                {/* Share buttons could go here */}
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}

        </ToolLayout>
    )
}
