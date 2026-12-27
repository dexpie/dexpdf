import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { FileJson, Download, FileSpreadsheet, AlertTriangle } from 'lucide-react'
import readXlsxFile from 'read-excel-file'

export default function ExcelToJsonTool() {
    const [file, setFile] = useState(null)
    const [json, setJson] = useState(null)
    const [error, setError] = useState('')
    const [isProcessing, setIsProcessing] = useState(false)

    const processFile = async (files) => {
        const f = files[0]
        if (!f) return
        setFile(f)
        setError('')
        setIsProcessing(true)

        try {
            const rows = await readXlsxFile(f)
            if (!rows || rows.length === 0) {
                setError('This spreadsheet appears to be empty — there are no rows to convert.')
                return
            }

            // First row is the header. Blank/duplicate headers are made unique
            // so columns never silently overwrite each other in the JSON.
            const seen = new Map()
            const headers = rows[0].map((header, index) => {
                const base = header === null || header === undefined || String(header).trim() === ''
                    ? `column_${index + 1}`
                    : String(header).trim()
                const count = (seen.get(base) || 0) + 1
                seen.set(base, count)
                return count === 1 ? base : `${base}_${count}`
            })

            const data = rows.slice(1).map(row => {
                const obj = {}
                headers.forEach((header, index) => {
                    const value = row ? row[index] : undefined
                    obj[header] = value === undefined ? null : value
                })
                return obj
            })

            setJson(JSON.stringify(data, null, 2))
        } catch (e) {
            console.error(e)
            setError('Failed to parse Excel file. Make sure it is a valid .xlsx spreadsheet.')
        } finally {
            setIsProcessing(false)
        }
    }

    const download = () => {
        const blob = new Blob([json], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${file.name.replace(/\.[^.]+$/, '')}.json`
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    const reset = () => {
        setJson(null)
        setFile(null)
        setError('')
    }

    return (
        <ToolLayout title="Excel to JSON" description="Convert Spreadsheet data to JSON.">
            <div className="max-w-4xl mx-auto">
                {error && (
                    <div role="alert" className="mb-6 flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                        <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
                    </div>
                )}
                {!json ? (
                    <FileDropZone
                        onFiles={processFile}
                        accept=".xlsx"
                        title={isProcessing ? "Processing..." : "Drop Excel file here"}
                        hint="First row is used as JSON keys. Blank or duplicate headers are renamed automatically."
                    />
                ) : (
                    <div className="flex flex-col gap-6">
                        <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-green-100 text-green-600 rounded-xl">
                                    <FileSpreadsheet className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-foreground">{file.name}</h3>
                                    <p className="text-sm text-muted-foreground">Converted successfully</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={reset} className="px-4 py-2 text-muted-foreground font-bold hover:text-destructive">Reset</button>
                                <button onClick={download} className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:opacity-90 shadow-lg">
                                    <Download className="w-4 h-4" /> Download JSON
                                </button>
                            </div>
                        </div>

                        <div className="bg-slate-900 rounded-3xl p-6 shadow-2xl overflow-hidden border border-slate-800">
                            <pre className="text-green-400 font-mono text-sm overflow-auto max-h-[500px]">
                                {json}
                            </pre>
                        </div>
                    </div>
                )}
            </div>
        </ToolLayout>
    )
}
