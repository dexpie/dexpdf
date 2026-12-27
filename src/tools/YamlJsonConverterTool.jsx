import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { ArrowRight, ArrowLeft, Check, Copy } from 'lucide-react'
import yaml from 'js-yaml'
import { useCopied } from '../hooks/useCopied'

function PaneCopyButton({ text, label }) {
    const { copied, copy } = useCopied()
    return (
        <button
            onClick={() => copy(text)}
            disabled={!text}
            aria-label={copied ? `${label} copied` : `Copy ${label}`}
            className="flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground disabled:opacity-40"
        >
            {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
        </button>
    )
}

export default function YamlJsonConverterTool() {
    const [left, setLeft] = useState('') // YAML
    const [right, setRight] = useState('') // JSON
    const [error, setError] = useState(null)

    const yamlToJson = () => {
        if (!left.trim()) {
            setRight('')
            setError('Enter YAML on the left first.')
            return
        }
        try {
            const obj = yaml.load(left)
            setRight(obj === undefined ? '' : JSON.stringify(obj, null, 2))
            setError(null)
        } catch (e) {
            setError('Invalid YAML: ' + e.message)
        }
    }

    const jsonToYaml = () => {
        if (!right.trim()) {
            setLeft('')
            setError('Enter JSON on the right first.')
            return
        }
        try {
            const obj = JSON.parse(right)
            setLeft(yaml.dump(obj))
            setError(null)
        } catch (e) {
            setError('Invalid JSON: ' + e.message)
        }
    }

    return (
        <ToolLayout title="YAML <-> JSON" description="Convert between YAML and JSON formats.">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 h-[600px]">

                <div className="flex flex-col bg-card rounded-3xl shadow p-4 border border-border">
                    <div className="flex items-center justify-between mb-2">
                        <label className="font-bold text-muted-foreground">YAML</label>
                        <PaneCopyButton text={left} label="YAML" />
                    </div>
                    <textarea
                        value={left} onChange={e => { setLeft(e.target.value); setError(null) }}
                        className="flex-1 resize-none outline-none font-mono text-xs p-4 bg-secondary rounded-xl"
                        placeholder="key: value..."
                    />
                </div>

                <div className="flex flex-col justify-center gap-4">
                    <button onClick={yamlToJson} aria-label="Convert YAML to JSON" className="p-4 bg-primary text-primary-foreground rounded-full shadow hover:scale-110 transition-all">
                        <ArrowRight className="w-6 h-6" />
                    </button>
                    <button onClick={jsonToYaml} aria-label="Convert JSON to YAML" className="p-4 bg-secondary text-foreground border border-border rounded-full shadow hover:scale-110 transition-all">
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                </div>

                <div className="flex flex-col bg-card rounded-3xl shadow p-4 border border-border">
                    <div className="flex items-center justify-between mb-2">
                        <label className="font-bold text-muted-foreground">JSON</label>
                        <PaneCopyButton text={right} label="JSON" />
                    </div>
                    <textarea
                        value={right} onChange={e => { setRight(e.target.value); setError(null) }}
                        className="flex-1 resize-none outline-none font-mono text-xs p-4 bg-secondary rounded-xl"
                        placeholder="{ ... }"
                    />
                </div>

            </div>
            {error && <div className="max-w-md mx-auto mt-4 p-4 bg-red-100 text-red-600 text-center rounded-xl font-bold">{error}</div>}
        </ToolLayout>
    )
}
