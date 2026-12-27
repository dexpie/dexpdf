import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Database, AlignLeft, Copy, Terminal } from 'lucide-react'
import { format } from 'sql-formatter'
import { useCopied } from '../hooks/useCopied'

export default function SqlFormatterTool() {
    const [input, setInput] = useState('SELECT * FROM users WHERE id = 1')
    const [output, setOutput] = useState('')
    const [language, setLanguage] = useState('sql')
    const [error, setError] = useState(null)
    const { copied, copy } = useCopied()

    const runFormat = (text, lang) => {
        try {
            setOutput(format(text, { language: lang }))
            setError(null)
        } catch (e) {
            setError(e.message)
            setOutput('')
        }
    }

    const handleFormat = () => runFormat(input, language)

    const handleLanguageChange = (next) => {
        setLanguage(next)
        // Re-format the already-formatted output in the new dialect so the
        // panel never shows a result from the wrong language.
        if (output) runFormat(input, next)
    }

    return (
        <ToolLayout title="SQL Formatter" description="Prettify SQL queries for readability.">
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-6 h-[600px]">

                {/* Input */}
                <div className="flex-1 flex flex-col bg-card rounded-3xl shadow-lg border border-border overflow-hidden">
                    <div className="bg-secondary p-4 border-b border-border flex justify-between items-center">
                        <label className="font-bold text-muted-foreground flex items-center gap-2">
                            <Terminal className="w-4 h-4" /> Raw SQL
                        </label>
                        <select
                            value={language}
                            onChange={e => handleLanguageChange(e.target.value)}
                            aria-label="SQL dialect"
                            className="text-xs font-bold bg-card border border-[hsl(var(--hairline)/0.4)] rounded-lg p-1 text-muted-foreground"
                        >
                            <option value="sql">Standard SQL</option>
                            <option value="postgresql">PostgreSQL</option>
                            <option value="mysql">MySQL</option>
                            <option value="mariadb">MariaDB</option>
                            <option value="tsql">T-SQL (SQL Server)</option>
                        </select>
                    </div>
                    <textarea
                        value={input}
                        onChange={e => { setInput(e.target.value); setError(null) }}
                        placeholder="SELECT * FROM table..."
                        className="flex-1 w-full p-6 resize-none outline-none font-mono text-sm leading-relaxed text-foreground bg-secondary/50"
                    />
                </div>

                {/* Controls */}
                <div className="flex flex-col justify-center gap-4">
                    <button
                        onClick={handleFormat}
                        className="p-4 bg-primary text-primary-foreground rounded-full shadow-lg hover:bg-primary/90 hover:scale-110 transition-all"
                        title="Format SQL"
                    >
                        <AlignLeft className="w-6 h-6" />
                    </button>
                </div>

                {/* Output */}
                <div className="flex-1 flex flex-col bg-slate-900 rounded-3xl shadow-lg border border-slate-800 overflow-hidden">
                    <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
                        <label className="font-bold text-muted-foreground flex items-center gap-2">
                            <Database className="w-4 h-4" /> Formatted
                        </label>
                        <button
                            onClick={() => copy(output)}
                            disabled={!output}
                            aria-label={copied ? 'Copied' : 'Copy formatted SQL'}
                            className="text-muted-foreground hover:text-white disabled:opacity-40"
                        >
                            {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                        </button>
                    </div>
                    <div className="flex-1 relative">
                        {error ? (
                            <div className="p-8 text-red-400 font-mono text-sm">{error}</div>
                        ) : (
                            <textarea
                                value={output}
                                readOnly
                                placeholder="Result..."
                                className="absolute inset-0 w-full h-full p-6 resize-none outline-none font-mono text-sm leading-relaxed bg-transparent text-green-400"
                            />
                        )}
                    </div>
                </div>

            </div>
        </ToolLayout>
    )
}
