'use client'
import React, { useState } from 'react'
import { PDFDocument, rgb } from 'pdf-lib'
import { v4 as uuidv4 } from 'uuid'
import * as pdfjsLib from 'pdfjs-dist'
import FilenameInput from '../components/FilenameInput'
import { getOutputFilename, getDefaultFilename } from '../utils/fileHelpers'
import { triggerConfetti } from '../utils/confetti'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import EditorCanvas from '../components/pdf-editor/EditorCanvas'
import { useTranslation } from 'react-i18next'
import { Eraser, Save, X, Trash2, Check, ShieldAlert, AlertTriangle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { configurePdfWorker } from '../utils/pdfWorker'
import { scanPageForSensitiveData, scanPageForText } from '../utils/pdfScanner'

configurePdfWorker()

export default function RedactTool() {
    const { t } = useTranslation()
    const [file, setFile] = useState(null)
    const [searchText, setSearchText] = useState('')

    // Redaction regions reuse the editor canvas coordinate model.
    const [regions, setRegions] = useState([])
    const [selectedId, setSelectedId] = useState(null)

    const [busy, setBusy] = useState(false)
    const [outputFileName, setOutputFileName] = useState('')
    const [errorMsg, setErrorMsg] = useState('')
    const [successMsg, setSuccessMsg] = useState('')
    const [sanitizeMode, setSanitizeMode] = useState(true) // Default to Secure (Rasterize)

    const [pageIndex, setPageIndex] = useState(1)
    const [pageCount, setPageCount] = useState(1)
    const [isScanning, setIsScanning] = useState(false)

    async function handleAutoRedact() {
        if (!file) return
        setIsScanning(true)
        setErrorMsg('')
        setSuccessMsg('')
        try {
            const matches = await scanPageForSensitiveData(file, pageIndex, 1.5) // Scale 1.5 matches EditorCanvas
            if (matches.length > 0) {
                setRegions(prev => [...prev, ...matches.map(match => ({ ...match, pageIndex }))])
                setSuccessMsg(`Found ${matches.length} potentially sensitive items on this page.`)
                triggerConfetti()
            } else {
                setSuccessMsg('No emails or phone numbers found on this page.')
            }
        } catch (err) {
            console.error(err)
            setErrorMsg('Scan failed: ' + err.message)
        } finally {
            setIsScanning(false)
        }

    }

    async function handleTextRedact() {
        if (!file || !searchText.trim()) return
        setIsScanning(true)
        setErrorMsg('')
        setSuccessMsg('')
        try {
            const matches = await scanPageForText(file, pageIndex, searchText, 1.5)
            if (matches.length > 0) {
                setRegions(prev => [...prev, ...matches.map(match => ({ ...match, pageIndex }))])
                setSuccessMsg(`Found ${matches.length} occurrences of "${searchText}" on this page.`)
                triggerConfetti()
            } else {
                setSuccessMsg(`Text "${searchText}" was not found on this page.`)
            }
        } catch (err) {
            console.error(err)
            setErrorMsg('Search failed: ' + err.message)
        } finally {
            setIsScanning(false)
        }
    }

    async function handleFileChange(files) {
        const f = files[0]
        if (!f) return
        setFile(f)
        setRegions([])
        setPageIndex(1)
        setOutputFileName(getDefaultFilename(f, '_redacted'))
        setErrorMsg('')
        setSuccessMsg('')
        try {
            const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise
            setPageCount(pdf.numPages)
        } catch (err) {
            setFile(null)
            setErrorMsg('Could not read this PDF.')
        }
    }

    const addRedactionBox = () => {
        const newRegion = {
            id: uuidv4(),
            type: 'rectangle', // EditorCanvas needs to support 'rectangle' or we mock it
            x: 100,
            y: 100,
            width: 200,
            height: 50,
            color: '#000000', // Black
            isRedaction: true,
            pageIndex
        }
        setRegions(prev => [...prev, newRegion])
        setSelectedId(newRegion.id)
    }

    const updateRegion = (id, updates) => {
        setRegions(prev => prev.map(el => el.id === id ? { ...el, ...updates } : el))
    }

    const deleteRegion = (id) => {
        setRegions(prev => prev.filter(el => el.id !== id))
        setSelectedId(null)
    }

    async function applyRedaction() {
        if (!file) return
        setBusy(true); setErrorMsg(''); setSuccessMsg('')

        try {
            const array = await file.arrayBuffer()
            const pdf = await PDFDocument.load(array)
            const pages = pdf.getPages()
            const scale = 1.5 // Standard editor scale

            regions.forEach(r => {
                const targetPage = pages[(r.pageIndex || pageIndex) - 1]
                if (!targetPage) return
                const { height } = targetPage.getSize()
                const pdfX = r.x / scale
                // PDF Y is bottom-left origin
                const pdfY = height - (r.y / scale) - (r.height / scale)

                targetPage.drawRectangle({
                    x: pdfX,
                    y: pdfY,
                    width: r.width / scale,
                    height: r.height / scale,
                    color: rgb(0, 0, 0)
                })
            })

            let finalPdfBytes

            if (sanitizeMode) {
                const editedPdfBytes = await pdf.save()
                const loadingTask = pdfjsLib.getDocument({ data: editedPdfBytes })
                const renderedPdf = await loadingTask.promise
                const newPdf = await PDFDocument.create()

                // Rasterize every page so the selected redaction cannot be
                // uncovered while preserving the complete document.
                for (let currentPage = 1; currentPage <= renderedPdf.numPages; currentPage++) {
                    const renderedPage = await renderedPdf.getPage(currentPage)
                    const viewport = renderedPage.getViewport({ scale: 2 })
                    const canvas = document.createElement('canvas')
                    canvas.width = viewport.width
                    canvas.height = viewport.height
                    const ctx = canvas.getContext('2d')
                    await renderedPage.render({ canvasContext: ctx, viewport }).promise

                    const sourceSize = pages[currentPage - 1].getSize()
                    const embeddedImage = await newPdf.embedJpg(canvas.toDataURL('image/jpeg', 0.9))
                    const newPage = newPdf.addPage([sourceSize.width, sourceSize.height])
                    newPage.drawImage(embeddedImage, {
                        x: 0,
                        y: 0,
                        width: sourceSize.width,
                        height: sourceSize.height
                    })
                }

                finalPdfBytes = await newPdf.save()

            } else {
                // Standard Mode: Just overlay squares (Text still searchable underneath)
                finalPdfBytes = await pdf.save()
            }

            const blob = new Blob([finalPdfBytes], { type: 'application/pdf' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = getOutputFilename(outputFileName || getDefaultFilename(file, '_redacted'), 'pdf')
            a.click()
            URL.revokeObjectURL(url)
            setSuccessMsg('Document successfully sanitized!')
            triggerConfetti()

        } catch (err) {
            console.error(err)
            setErrorMsg('Redaction failed: ' + err.message)
        } finally {
            setBusy(false)
        }
    }

    return (
        <ToolLayout title="Redact PDF (Secure)" description="Permanently remove sensitive information.">
            <div className="max-w-7xl mx-auto">
                {!file ? (
                    <FileDropZone onFiles={handleFileChange} accept="application/pdf" />
                ) : (
                    <div className="flex flex-col gap-6">
                        {/* Toolbar */}
                        <div className="flex items-center justify-between bg-card p-3 rounded-2xl shadow-xl sticky top-4 z-40 border border-border">
                            <div className="flex gap-4 items-center">
                                <button onClick={addRedactionBox} className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl hover:bg-slate-700 font-bold transition-all shadow-lg shadow-slate-900/20">
                                    <Eraser className="w-4 h-4" /> Add Box
                                </button>

                                <button
                                    onClick={handleAutoRedact}
                                    disabled={isScanning}
                                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-xl hover:shadow-lg hover:shadow-purple-500/30 font-bold transition-all disabled:opacity-70"
                                >
                                    {isScanning ? (
                                        <>
                                            <span className="flex items-end gap-1" aria-hidden="true"><span className="dex-bounce-dot bg-current" /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.15s' }} /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.3s' }} /></span>
                                            Scanning...
                                        </>
                                    ) : (
                                        <>Auto Redact</>
                                    )}
                                </button>

                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={sanitizeMode}
                                        onChange={e => setSanitizeMode(e.target.checked)}
                                        className="w-5 h-5 rounded border-gray-300 text-red-600 focus:ring-red-500"
                                    />
                                    <div className="flex flex-col leading-tight">
                                        <span className="font-bold text-foreground flex items-center gap-1">
                                            Secure Burn {sanitizeMode && <ShieldAlert className="w-3 h-3 text-green-500" />}
                                        </span>
                                        <span className="text-[10px] text-muted-foreground">Converts page to image (Unsearchable)</span>
                                    </div>
                                </label>
                            </div>

                        </div>

                        {/* Find & Redact Group */}
                        <div className="flex items-center gap-2 pl-4 border-l border-border">
                            <button
                                onClick={() => { setPageIndex(value => Math.max(1, value - 1)); setSelectedId(null) }}
                                disabled={pageIndex <= 1}
                                className="px-3 py-2 bg-secondary rounded-xl text-xs font-bold disabled:opacity-40"
                            >
                                Previous
                            </button>
                            <span className="text-xs font-bold text-muted-foreground">Page {pageIndex} of {pageCount}</span>
                            <button
                                onClick={() => { setPageIndex(value => Math.min(pageCount, value + 1)); setSelectedId(null) }}
                                disabled={pageIndex >= pageCount}
                                className="px-3 py-2 bg-secondary rounded-xl text-xs font-bold disabled:opacity-40"
                            >
                                Next
                            </button>
                        </div>

                        <div className="flex items-center gap-2 pl-4 border-l border-border">
                            <div className="relative">
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={e => setSearchText(e.target.value)}
                                    placeholder="Find text..."
                                    className="pl-3 pr-8 py-2 bg-secondary border border-border rounded-xl w-40 text-sm focus:ring-2 ring-purple-500 focus:outline-none"
                                    onKeyDown={e => e.key === 'Enter' && handleTextRedact()}
                                />
                                {searchText && (
                                    <button onClick={() => setSearchText('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-muted-foreground">
                                        <X className="w-3 h-3" />
                                    </button>
                                )}
                            </div>
                            <button
                                onClick={handleTextRedact}
                                disabled={busy || !searchText}
                                className="px-3 py-2 bg-secondary hover:bg-secondary text-foreground rounded-xl font-bold text-xs transition-all disabled:opacity-50"
                            >
                                Redact Matches
                            </button>
                        </div>

                        <div className="flex items-center gap-2 pl-4 border-l border-border">
                            <FilenameInput value={outputFileName} onChange={e => setOutputFileName(e.target.value)} placeholder="redacted" className="w-32" />
                            <button
                                onClick={applyRedaction}
                                disabled={busy}
                                className="bg-red-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                            >
                                {busy ? 'Sanitizing...' : <><Save className="w-4 h-4" /> Save Securely</>}
                            </button>
                        </div>


                        {/* Editor Area */}
                        <div className="relative bg-secondary rounded-3xl p-8 min-h-[800px] flex justify-center border border-border">
                            <div className="relative">
                                <EditorCanvas
                                    file={file}
                                    pageIndex={pageIndex}
                                    elements={regions.filter(r => (r.pageIndex || pageIndex) === pageIndex).map(r => ({
                                        ...r,
                                        content: '',
                                        style: { backgroundColor: 'black', opacity: 1 }
                                    }))}
                                    onUpdateElement={updateRegion}
                                    onSelectElement={setSelectedId}
                                    onDeleteElement={deleteRegion}
                                    selectedElementId={selectedId}
                                    isRedactionMode={true} // Hint to canvas to render black boxes
                                />
                            </div>
                        </div>

                        <AnimatePresence>
                            {successMsg && (
                                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-green-600 text-white px-6 py-3 rounded-full font-bold shadow-2xl flex items-center gap-2">
                                    <Check className="w-5 h-5" /> {successMsg}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </ToolLayout >
    )
}
