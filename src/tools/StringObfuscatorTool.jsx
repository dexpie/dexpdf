import React, { useState, useCallback } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Check, Copy } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

function toBase64(text) {
    const bytes = new TextEncoder().encode(text)
    let binary = ''
    for (let i = 0; i < bytes.length; i += 8192) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
    }
    return btoa(binary)
}

const rot13 = (str) => {
    return str.replace(/[a-zA-Z]/g, function (c) {
        return String.fromCharCode((c <= "Z" ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26);
    });
}

export default function StringObfuscatorTool() {
    const [input, setInput] = useState('Secret Message')
    const [output, setOutput] = useState('')
    const [mode, setMode] = useState('rot13')

    const { copied, copy } = useCopied()

    const process = useCallback(() => {
        let res = ''
        if (mode === 'rot13') res = rot13(input)
        if (mode === 'base64') res = toBase64(input)
        if (mode === 'reverse') res = [...input].reverse().join('')
        if (mode === 'binary') res = [...input].map(char => char.codePointAt(0).toString(2).padStart(8, '0')).join(' ')
        setOutput(res)
    }, [input, mode])

    React.useEffect(() => {
        process()
    }, [process])

    return (
        <ToolLayout title="String Obfuscator" description="Hide text with ROT13, Base64, and more.">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">

                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-col gap-4">
                    <textarea
                        value={input} onChange={e => setInput(e.target.value)}
                        className="flex-1 w-full p-4 bg-secondary rounded-xl outline-none font-mono text-sm resize-none h-48"
                        placeholder="Input..."
                    />
                    <div className="flex gap-2 flex-wrap">
                        {['rot13', 'base64', 'reverse', 'binary'].map(m => (
                            <button
                                key={m} onClick={() => setMode(m)}
                                className={`px-4 py-2 rounded-lg font-bold text-xs uppercase ${mode === m ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'}`}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="bg-slate-900 p-6 rounded-3xl shadow-lg border border-slate-800 flex flex-col relative">
                    <label className="text-muted-foreground text-xs font-bold uppercase mb-2">Obfuscated Output</label>
                    <div className="flex-1 font-mono text-green-400 break-all overflow-auto p-2">
                        {output}
                    </div>
                    <button
                        onClick={() => copy(output)}
                        disabled={!output}
                        aria-label={copied ? 'Copied' : 'Copy output'}
                        className="absolute top-6 right-6 p-2 bg-card/10 hover:bg-card/20 text-white rounded-lg disabled:opacity-40"
                    >
                        {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                </div>

            </div>
        </ToolLayout>
    )
}
