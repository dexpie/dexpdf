import React, { useMemo, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Link, Search, Globe, Folder, Hash, AtSign } from 'lucide-react'

function parseUrl(raw) {
    const trimmed = raw.trim()
    if (!trimmed) return { error: 'empty' }
    try {
        return { parsed: new URL(trimmed), normalized: false }
    } catch {
        // Tolerate pasting a bare host like "example.com/path".
        if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) && !trimmed.startsWith('//')) {
            try {
                return { parsed: new URL(`https://${trimmed}`), normalized: true }
            } catch {
                return { error: 'invalid' }
            }
        }
        return { error: 'invalid' }
    }
}

export default function UrlParserTool() {
    const [url, setUrl] = useState('https://www.dexpdf.com/tools/search?q=pdf&sort=desc#top')

    const { parsed, error, normalized } = useMemo(() => {
        const result = parseUrl(url)
        if (!result.parsed) return { parsed: null, error: result.error, normalized: false }
        const u = result.parsed
        // Keep duplicate query keys instead of overwriting them.
        const params = []
        u.searchParams.forEach((val, key) => params.push({ key, val }))
        return {
            parsed: {
                protocol: u.protocol,
                hostname: u.hostname,
                port: u.port,
                pathname: u.pathname,
                hash: u.hash,
                username: u.username,
                origin: u.origin,
                href: u.href,
                params,
            },
            error: null,
            normalized: result.normalized,
        }
    }, [url])

    return (
        <ToolLayout title="URL Parser" description="Break down URLs into protocol, host, path, and queries.">
            <div className="max-w-4xl mx-auto flex flex-col gap-8">
                {/* Input */}
                <div className="bg-card p-6 rounded-3xl shadow-lg border border-border">
                    <label className="text-sm font-bold text-muted-foreground uppercase mb-2 block">Enter URL</label>
                    <input
                        type="text"
                        value={url}
                        onChange={e => setUrl(e.target.value)}
                        className="w-full p-4 bg-secondary border border-border rounded-xl font-bold text-foreground outline-none focus:ring-2 ring-primary"
                        placeholder="https://example.com/path?query=123"
                        spellCheck={false}
                    />
                    <p className="mt-2 text-xs text-muted-foreground font-bold">A bare host like example.com/path is treated as an https:// URL.</p>
                </div>

                {parsed ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        {/* Components */}
                        <div className="bg-card p-6 rounded-3xl shadow-lg border border-border space-y-4">
                            <h3 className="font-bold text-xl text-foreground mb-4 border-b pb-2">Components</h3>

                            <ComponentRow icon={<Globe className="w-5 h-5" />} iconClass="bg-primary/10 text-primary" label="Protocol" value={parsed.protocol} />
                            <ComponentRow icon={<AtSign className="w-5 h-5" />} iconClass="bg-secondary text-muted-foreground" label="Host" value={parsed.hostname || '—'} />
                            {parsed.port && <ComponentRow icon={<Globe className="w-5 h-5" />} iconClass="bg-secondary text-muted-foreground" label="Port" value={parsed.port} />}
                            {parsed.username && <ComponentRow icon={<AtSign className="w-5 h-5" />} iconClass="bg-secondary text-muted-foreground" label="Username" value={parsed.username} />}
                            <ComponentRow icon={<Folder className="w-5 h-5" />} iconClass="bg-secondary text-muted-foreground" label="Path" value={parsed.pathname || '/'} />
                            <ComponentRow icon={<Hash className="w-5 h-5" />} iconClass="bg-secondary text-muted-foreground" label="Hash / Fragment" value={parsed.hash || '—'} />
                            {parsed.origin && parsed.origin !== 'null' && (
                                <ComponentRow icon={<Link className="w-5 h-5" />} iconClass="bg-secondary text-muted-foreground" label="Origin" value={parsed.origin} />
                            )}
                            <div className="pt-2 border-t border-border">
                                <div className="text-xs font-bold text-muted-foreground uppercase mb-1">Normalized URL{normalized ? ' (https:// assumed)' : ''}</div>
                                <div className="font-mono text-sm font-bold text-primary break-all">{parsed.href}</div>
                            </div>
                        </div>

                        {/* Query Params */}
                        <div className="bg-card p-6 rounded-3xl shadow-lg border border-border">
                            <h3 className="font-bold text-xl text-foreground mb-4 border-b pb-2 flex items-center gap-2">
                                <Search className="w-5 h-5 text-muted-foreground" />
                                Query Parameters
                                <span className="text-xs font-bold text-muted-foreground">({parsed.params.length})</span>
                            </h3>
                            {parsed.params.length > 0 ? (
                                <div className="space-y-3">
                                    {parsed.params.map((param, idx) => (
                                        <div key={idx} className="flex justify-between items-center gap-3 bg-secondary p-3 rounded-xl border border-border">
                                            <span className="font-bold text-muted-foreground break-all">{param.key}</span>
                                            <span className="font-mono text-primary bg-primary/10 px-2 py-1 rounded text-sm break-all text-right">{param.val || '∅'}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-muted-foreground text-center py-10 italic">No query parameters found.</div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div role="alert" className="text-center p-12 bg-destructive/10 text-destructive rounded-3xl font-bold">
                        {error === 'empty' ? 'Enter a URL to parse it.' : 'Invalid URL — check the address and try again.'}
                    </div>
                )}
            </div>
        </ToolLayout>
    )
}

function ComponentRow({ icon, iconClass, label, value }) {
    return (
        <div className="flex items-center gap-4">
            <div className={`p-3 rounded-lg shrink-0 ${iconClass}`}>{icon}</div>
            <div className="min-w-0">
                <div className="text-xs font-bold text-muted-foreground uppercase">{label}</div>
                <div className="font-mono font-bold text-foreground break-all">{value}</div>
            </div>
        </div>
    )
}
