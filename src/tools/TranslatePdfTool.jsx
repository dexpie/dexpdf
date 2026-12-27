import React, { useState, useEffect } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import AiModelSelect from '../components/common/AiModelSelect'
import FileDropZone from '../components/common/FileDropZone'
import ActionButtons from '../components/common/ActionButtons'
import { Languages, Globe, ArrowRight, CheckCircle, AlertTriangle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { triggerConfetti } from '../utils/confetti'
import * as pdfjsLib from 'pdfjs-dist'
import { configurePdfWorker } from '../utils/pdfWorker'
import { getStoredApiKey, setStoredApiKey, generateContent } from '../services/gemini'

configurePdfWorker()

const ApiKeyModal = ({ onSave, onClose }) => {
    const [input, setInput] = useState('')
    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-card dark:bg-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-border dark:border-slate-700">
                <div className="text-center mb-6">
                    <div className="w-12 h-12 bg-primary/10 dark:bg-primary/15 text-primary dark:text-primary rounded-full flex items-center justify-center mx-auto mb-4">
                        <Globe className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground dark:text-slate-200">Enable AI Translation</h3>
                    <p className="text-sm text-muted-foreground dark:text-muted-foreground mt-2">
                        To translate documents, please enter your free Google Gemini API Key.
                        It stays in this browser tab and requests go straight to Google — never through our servers.
                    </p>
                </div>
                <input
                    type="password"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Enter Gemini API Key"
                    className="w-full p-3 rounded-xl border border-border dark:border-slate-600 bg-secondary dark:bg-slate-900 text-foreground dark:text-slate-200 mb-4 focus:ring-2 ring-primary outline-none"
                />
                <button
                    onClick={() => { if (input) onSave(input) }}
                    className="w-full py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-bold transition-all"
                >
                    Save & Continue
                </button>
                <div className="mt-4 text-center">
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">
                        Get a free API Key here
                    </a>
                </div>
            </div>
        </div>
    )
}

export default function TranslatePdfTool() {
    const [file, setFile] = useState(null)
    const [busy, setBusy] = useState(false)
    const [targetLang, setTargetLang] = useState('es')
    const [progress, setProgress] = useState(0)
    const [status, setStatus] = useState('')
    const [completed, setCompleted] = useState(false)
    const [translatedText, setTranslatedText] = useState('')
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

    const languages = [
        { code: 'es', name: 'Spanish' },
        { code: 'fr', name: 'French' },
        { code: 'de', name: 'German' },
        { code: 'id', name: 'Indonesian' },
        { code: 'zh', name: 'Chinese' },
        { code: 'ja', name: 'Japanese' },
    ]

    const handleFileChange = (files) => {
        if (files[0]) setFile(files[0])
        setCompleted(false)
        setProgress(0)
        setError('')
    }

    const startTranslation = async () => {
        if (!apiKey) {
            setShowKeyModal(true)
            return
        }
        setBusy(true)
        setCompleted(false)
        setTranslatedText('')
        setError('')

        try {
            // 1. Extract Text
            setStatus("Extracting text from PDF...")
            setProgress(10)

            const buffer = await file.arrayBuffer()
            const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
            const maxPages = Math.min(pdf.numPages, 20)
            const pageTexts = []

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
                pageTexts.push(pageText.trim())
                setProgress(10 + (i / maxPages) * 30) // up to 40%
            }
            if (!pageTexts.join('').trim()) throw new Error('No extractable text found. Run OCR first for scanned PDFs.')

            // 2. Translate page by page (preserves structure, covers up to
            // 20 pages instead of truncating one big prompt at 30k chars)
            const targetLangName = languages.find(l => l.code === targetLang)?.name || targetLang
            const translatedPages = []
            for (let i = 0; i < pageTexts.length; i++) {
                const pageText = pageTexts[i]
                if (!pageText) {
                    translatedPages.push('')
                    continue
                }
                setStatus(`AI Translating page ${i + 1} of ${pageTexts.length}...`)
                setProgress(50 + ((i + 1) / pageTexts.length) * 45)
                const prompt = `
            Translate the following text to ${targetLangName}.
            Maintain the original tone and structure as much as possible.
            Output ONLY the translated text.

            Text:
            """
            ${pageText}
            """
            `
                try {
                    translatedPages.push(await generateContent(apiKey, prompt))
                } catch (error) {
                    if (error.message?.includes('API Key')) {
                        setShowKeyModal(true)
                        setBusy(false)
                        return
                    }
                    throw new Error(`Translation failed on page ${i + 1}: ${error.message || error}`)
                }
            }

            setTranslatedText(translatedPages.filter(Boolean).join('\n\n'))
            setStatus("Finalizing...")
            setProgress(100)
            setCompleted(true)
            triggerConfetti()

        } catch (error) {
            console.error("Translation Error:", error)
            setError(error.message || 'Translation failed. Check the API key or try another file.')
        } finally {
            setBusy(false)
        }
    }

    return (
        <ToolLayout title="Translate PDF Text" description="Extract and translate text from up to the first 20 PDF pages using Gemini.">
            <AnimatePresence>
                {showKeyModal && <ApiKeyModal onSave={handleSaveKey} onClose={() => setShowKeyModal(false)} />}
            </AnimatePresence>
            <div className="max-w-4xl mx-auto">
                <div className="bg-card dark:bg-slate-800 p-8 rounded-3xl shadow-xl border border-border dark:border-slate-700 transition-colors">
                    {!file ? (
                        <FileDropZone onFiles={handleFileChange} accept="application/pdf" hint="Upload PDF to translate" />
                    ) : (
                        <div className="flex flex-col gap-8">
                            {/* File Header */}
                            <div className="flex items-center gap-4 bg-secondary dark:bg-slate-900 p-4 rounded-2xl border border-border dark:border-slate-700">
                                <div className="w-12 h-12 bg-primary/10 dark:bg-primary/15 text-primary dark:text-primary rounded-xl flex items-center justify-center">
                                    <Globe className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-foreground dark:text-slate-200">{file.name}</h3>
                                    <p className="text-xs text-muted-foreground dark:text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                                </div>
                                <button onClick={() => setFile(null)} className="ml-auto text-muted-foreground hover:text-red-500 font-bold text-sm transition-colors">Change</button>
                            </div>

                            {!completed ? (
                                <>
                                    {/* Language Selector */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                                        <div className="p-4 rounded-2xl border-2 border-border dark:border-slate-700 bg-secondary dark:bg-slate-900 flex items-center justify-between opacity-70">
                                            <span className="font-bold text-muted-foreground dark:text-muted-foreground">Auto-Detect</span>
                                            <span className="text-xs bg-secondary dark:bg-slate-700 px-2 py-1 rounded-full text-muted-foreground dark:text-muted-foreground">Source</span>
                                        </div>
                                        <div className="flex justify-center md:hidden"><ArrowRight className="w-6 h-6 text-muted-foreground dark:text-muted-foreground rotate-90" /></div>
                                        <div className="hidden md:flex justify-center"><ArrowRight className="w-6 h-6 text-muted-foreground dark:text-muted-foreground" /></div>

                                        <div className="grid grid-cols-2 gap-2">
                                            {languages.map(lang => (
                                                <button
                                                    key={lang.code}
                                                    onClick={() => setTargetLang(lang.code)}
                                                    className={`p-3 rounded-xl border-2 text-left transition-all flex items-center gap-2 ${targetLang === lang.code ? 'border-primary bg-primary/10 dark:bg-primary/15 ring-2 ring-ring dark:ring-primary/30' : 'border-border dark:border-slate-700 hover:border-primary/40 dark:hover:border-primary/40 hover:bg-secondary dark:hover:bg-slate-800'}`}
                                                >
                                                    <span className="font-bold text-foreground dark:text-slate-200 text-sm">{lang.name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <AiModelSelect className="max-w-xs" />

                                    {/* Progress Bar */}
                                    {busy && (
                                        <div className="space-y-2">
                                            <div className="flex justify-between text-sm font-bold text-muted-foreground dark:text-muted-foreground">
                                                <span>{status}</span>
                                                <span>{Math.round(progress)}%</span>
                                            </div>
                                            <div className="h-3 bg-secondary dark:bg-slate-700 rounded-full overflow-hidden">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${progress}%` }}
                                                    className="h-full bg-primary rounded-full"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Action */}
                                    {error && <div role="alert" className="mb-4 flex gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="h-5 w-5 shrink-0" />{error}</div>}
                                    <ActionButtons
                                        primaryText={busy ? 'Translating...' : 'Start Translation'}
                                        onPrimary={startTranslation}
                                        loading={busy}
                                        icon={Languages}
                                        className="w-full"
                                    />
                                </>
                            ) : (
                                <div className="text-center py-8">
                                    <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <CheckCircle className="w-10 h-10" />
                                    </motion.div>
                                    <h3 className="text-2xl font-bold text-foreground mb-2">Translation Complete!</h3>
                                    <p className="text-muted-foreground mb-8 max-w-md mx-auto">Your document has been translated to {languages.find(l => l.code === targetLang)?.name}.</p>

                                    <div className="bg-secondary dark:bg-slate-900 p-6 rounded-xl border border-border dark:border-slate-700 text-left max-h-96 overflow-y-auto mb-6 whitespace-pre-wrap">
                                        {translatedText}
                                    </div>

                                    <div className="flex gap-4 justify-center">
                                        <button
                                            onClick={() => navigator.clipboard.writeText(translatedText)}
                                            className="px-6 py-3 bg-card border border-border text-foreground rounded-xl font-bold hover:bg-secondary transition-all"
                                        >
                                            Copy Text
                                        </button>
                                        <button
                                            onClick={() => {
                                                const blob = new Blob([translatedText], { type: 'text/plain' })
                                                const url = URL.createObjectURL(blob)
                                                const a = document.createElement('a')
                                                a.href = url
                                                a.download = `translated_${targetLang}.txt`
                                                a.click()
                                            }}
                                            className="px-8 py-3 bg-primary text-primary-foreground rounded-xl font-bold shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all transform hover:scale-105"
                                        >
                                            Download Text
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="mt-8 text-center text-xs text-muted-foreground max-w-lg mx-auto">
                    <AlertTriangle className="w-4 h-4 inline mr-1" />
                    Translation is experimental. Extracted text is sent to Google Gemini when you run this tool.
                </div>
            </div>
        </ToolLayout>
    )
}
