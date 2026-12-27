import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, FileJson, FileSpreadsheet, ArrowLeftRight, Download, Copy, Trash2, AlertTriangle } from 'lucide-react'
import Papa from 'papaparse'
import { useCopied } from '../hooks/useCopied'

export default function DataConverterTool() {
    const [input, setInput] = useState('')
    const [output, setOutput] = useState('')
    const [error, setError] = useState('')
    const [mode, setMode] = useState('csv2json') // csv2json, json2csv
    const { copied, copy, resetCopied } = useCopied()

    const convert = () => {
        if (!input.trim()) {
            setError(`Paste ${mode === 'csv2json' ? 'CSV' : 'JSON'} to convert first.`)
            return
        }
        setError('')
        resetCopied()

        if (mode === 'csv2json') {
            Papa.parse(input, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => {
                    setOutput(JSON.stringify(results.data, null, 2))
                    if (results.errors?.length) {
                        setError(`Converted with ${results.errors.length} CSV warning(s): ${results.errors[0].message}. Check the output rows.`)
                    }
                },
                error: (err) => {
                    setError('Error parsing CSV: ' + err.message)
                    setOutput('')
                }
            })
            return
        }

        let jsonData
        try {
            jsonData = JSON.parse(input)
        } catch (e) {
            setError('Invalid JSON: ' + e.message)
            setOutput('')
            return
        }

        if (!Array.isArray(jsonData) || jsonData.length === 0) {
            setError('JSON must be a non-empty array of objects, e.g. [{ "name": "Ada", "age": 36 }].')
            setOutput('')
            return
        }
        if (!jsonData.every(row => row && typeof row === 'object' && !Array.isArray(row))) {
            setError('Every JSON item must be an object. Scalars or nested arrays cannot become CSV columns.')
            setOutput('')
            return
        }

        // Union of all keys (in first-seen order) so later rows' extra fields
        // are not silently dropped by Papa.unparse's first-row defaults.
        const fields = []
        const seen = new Set()
        jsonData.forEach(row => {
            Object.keys(row).forEach(key => {
                if (!seen.has(key)) {
                    seen.add(key)
                    fields.push(key)
                }
            })
        })
        if (!fields.length) {
            setError('These objects have no fields to turn into CSV columns.')
            setOutput('')
            return
        }
        setOutput(Papa.unparse({ fields, data: jsonData }))
    }

    const swap = () => {
        setMode(mode === 'csv2json' ? 'json2csv' : 'csv2json')
        // Only feed the output back as input when there is output; otherwise
        // keep the typed input instead of wiping it.
        if (output) setInput(output)
        setOutput('')
        setError('')
        resetCopied()
    }

    const download = () => {
        if (!output) return
        const isJson = mode === 'csv2json'
        const blob = new Blob([output], { type: isJson ? 'application/json' : 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `converted_data.${isJson ? 'json' : 'csv'}`
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    return (
        <ToolLayout title="Data Converter" description="Convert between CSV and JSON formats.">
            <div className="max-w-6xl mx-auto flex flex-col gap-6">
                {/* Controls */}
                <div className="flex justify-center items-center gap-4 bg-card p-4 rounded-2xl shadow-sm border border-border">
                    <span className={`font-bold ${mode === 'csv2json' ? 'text-primary' : 'text-muted-foreground'}`}>CSV</span>
                    <button onClick={swap} className="p-2 bg-secondary rounded-full hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors">
                        <ArrowLeftRight className="w-5 h-5" />
                    </button>
                    <span className={`font-bold ${mode === 'json2csv' ? 'text-primary' : 'text-muted-foreground'}`}>JSON</span>
                </div>

                {error && (
                    <div role="alert" className="flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                        <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[500px]">
                    {/* Input */}
                    <div className="flex flex-col bg-card rounded-3xl shadow-lg border border-border overflow-hidden">
                        <div className="bg-secondary p-4 border-b border-border flex justify-between items-center">
                            <label className="font-bold text-muted-foreground flex items-center gap-2">
                                {mode === 'csv2json' ? <FileSpreadsheet className="w-4 h-4" /> : <FileJson className="w-4 h-4" />}
                                Input
                            </label>
                            <button onClick={() => { setInput(''); setError('') }} aria-label="Clear input" className="text-muted-foreground hover:text-destructive">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                        <textarea
                            value={input}
                            onChange={e => { setInput(e.target.value); setError('') }}
                            placeholder={mode === 'csv2json' ? "Paste CSV here..." : "Paste JSON here..."}
                            className="flex-1 w-full p-6 resize-none outline-none font-mono text-sm leading-relaxed"
                        />
                    </div>

                    {/* Output */}
                    <div className="flex flex-col bg-slate-900 rounded-3xl shadow-lg border border-slate-800 overflow-hidden relative">
                        <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
                            <label className="font-bold text-muted-foreground flex items-center gap-2">
                                {mode === 'json2csv' ? <FileSpreadsheet className="w-4 h-4" /> : <FileJson className="w-4 h-4" />}
                                Output
                            </label>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => copy(output)}
                                    disabled={!output}
                                    aria-label={copied ? 'Output copied' : 'Copy output'}
                                    className="text-muted-foreground hover:text-white disabled:opacity-40"
                                >
                                    {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                                </button>
                                <button onClick={download} disabled={!output} aria-label="Download output" className="text-primary hover:text-primary disabled:opacity-40">
                                    <Download className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        <textarea
                            value={output}
                            readOnly
                            placeholder="Result will appear here..."
                            className="flex-1 w-full p-6 resize-none outline-none font-mono text-sm leading-relaxed bg-transparent text-green-400"
                        />

                        <div className="absolute bottom-6 right-6">
                            <button
                                onClick={convert}
                                disabled={!input.trim()}
                                className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold shadow-lg hover:scale-105 transition-transform flex items-center gap-2 disabled:opacity-50"
                            >
                                <ArrowLeftRight className="w-4 h-4" /> Convert
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </ToolLayout>
    )
}
