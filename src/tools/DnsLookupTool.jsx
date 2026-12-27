import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Search, Globe, Server, Activity } from 'lucide-react'

// Record types offered in the picker.
const TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS', 'SOA', 'PTR']

// DNS record type codes returned by the API (not array indexes!).
const TYPE_NAMES = {
    1: 'A', 2: 'NS', 5: 'CNAME', 6: 'SOA', 12: 'PTR', 15: 'MX', 16: 'TXT', 28: 'AAAA',
}

const STATUS_NAMES = {
    0: 'NOERROR', 1: 'FORMERR', 2: 'SERVFAIL', 3: 'NXDOMAIN', 4: 'NOTIMP', 5: 'REFUSED',
}

function RecordList({ records, title }) {
    if (!records?.length) return null
    return (
        <div className="bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-800 space-y-4">
            {title && <h3 className="font-bold text-white">{title}</h3>}
            {records.map((rec, i) => (
                <div key={i} className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800 last:border-0 last:pb-0">
                    <div className="flex items-center gap-4">
                        <div className="min-w-14 h-10 px-2 rounded-full bg-slate-800 flex items-center justify-center text-muted-foreground font-bold text-xs">
                            {TYPE_NAMES[rec.type] || rec.type}
                        </div>
                        <div>
                            <div className="font-bold text-white break-all">{rec.name}</div>
                            <div className="text-xs text-slate-400">TTL: {rec.TTL}s</div>
                        </div>
                    </div>
                    <div className="font-mono text-green-400 font-bold break-all">
                        {rec.data}
                    </div>
                </div>
            ))}
        </div>
    )
}

export default function DnsLookupTool() {
    const [domain, setDomain] = useState('google.com')
    const [type, setType] = useState('A')
    const [results, setResults] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const lookup = async () => {
        const name = domain.trim()
        if (!name) {
            setError('Enter a domain name first.')
            return
        }
        setLoading(true)
        setError(null)
        setResults(null)

        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 15000)
        try {
            const res = await fetch(
                `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`,
                { signal: controller.signal },
            )
            if (!res.ok) throw new Error(`DNS query failed (HTTP ${res.status})`)
            setResults(await res.json())
        } catch (e) {
            setError(e.name === 'AbortError' ? 'The lookup timed out after 15 seconds. Try again.' : (e.message || 'Lookup failed.'))
        } finally {
            clearTimeout(timeout)
            setLoading(false)
        }
    }

    return (
        <ToolLayout title="DNS Lookup" description="Query DNS records via Google DoH.">
            <div className="max-w-4xl mx-auto flex flex-col gap-8">
                {/* Controls */}
                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-col md:flex-row gap-4">
                    <input
                        value={domain}
                        onChange={e => setDomain(e.target.value)}
                        placeholder="example.com"
                        className="flex-1 p-3 bg-secondary border border-border rounded-xl font-bold"
                        onKeyDown={e => e.key === 'Enter' && lookup()}
                    />
                    <select
                        value={type}
                        onChange={e => setType(e.target.value)}
                        className="p-3 bg-secondary border border-border rounded-xl font-bold w-32"
                    >
                        {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <button
                        onClick={lookup}
                        disabled={loading}
                        className="px-8 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
                    >
                        {loading ? <span className="flex items-end gap-1" aria-hidden="true"><span className="dex-bounce-dot bg-current" /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.15s' }} /><span className="dex-bounce-dot bg-current" style={{ animationDelay: '0.3s' }} /></span> : <Search className="w-5 h-5" />}
                        Lookup
                    </button>
                </div>

                {/* Results */}
                {error && (
                    <div role="alert" className="p-4 bg-destructive/10 text-destructive rounded-xl font-bold flex items-center gap-2">
                        {error}
                    </div>
                )}

                {results && (
                    <div className="flex flex-col gap-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-card p-4 rounded-xl border border-border shadow-sm">
                                <div className="text-xs uppercase text-muted-foreground font-bold mb-1">Status</div>
                                <div className={`font-bold ${results.Status === 0 ? 'text-green-600 dark:text-green-400' : 'text-destructive'}`}>
                                    {STATUS_NAMES[results.Status] || `Error ${results.Status}`}
                                    {results.Status === 3 ? ' — domain does not exist' : ''}
                                </div>
                            </div>
                            <div className="bg-card p-4 rounded-xl border border-border shadow-sm">
                                <div className="text-xs uppercase text-muted-foreground font-bold mb-1">DoH Provider</div>
                                <div className="font-bold text-primary">Google Public DNS</div>
                            </div>
                        </div>

                        {results.Answer ? (
                            <RecordList records={results.Answer} title={`${type} records`} />
                        ) : (
                            <>
                                <div className="text-center p-8 bg-secondary text-muted-foreground rounded-3xl font-bold">
                                    {results.Status === 3
                                        ? 'This domain does not exist (NXDOMAIN).'
                                        : 'No answer records were returned for this query.'}
                                </div>
                                {results.Authority && (
                                    <RecordList records={results.Authority} title="Authority (zone servers)" />
                                )}
                            </>
                        )}
                    </div>
                )}
            </div>
        </ToolLayout>
    )
}
