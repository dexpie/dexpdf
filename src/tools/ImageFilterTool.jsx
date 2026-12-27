import React, { useRef, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { Check, Sliders, Download, Copy, X } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

const IDENTITY = { blur: 0, brightness: 100, contrast: 100, grayscale: 0, hueRotate: 0, invert: 0, opacity: 100, saturate: 100, sepia: 0 }

export default function ImageFilterTool() {
    const [image, setImage] = useState(null)
    const [downloadError, setDownloadError] = useState('')
    const [filters, setFilters] = useState({ ...IDENTITY })
    const imageUrlRef = useRef(null)
    const { copied, copy } = useCopied()

    // Only non-identity functions go into the generated CSS.
    const filterParts = []
    if (filters.blur !== IDENTITY.blur) filterParts.push(`blur(${filters.blur}px)`)
    if (filters.brightness !== IDENTITY.brightness) filterParts.push(`brightness(${filters.brightness}%)`)
    if (filters.contrast !== IDENTITY.contrast) filterParts.push(`contrast(${filters.contrast}%)`)
    if (filters.grayscale !== IDENTITY.grayscale) filterParts.push(`grayscale(${filters.grayscale}%)`)
    if (filters.hueRotate !== IDENTITY.hueRotate) filterParts.push(`hue-rotate(${filters.hueRotate}deg)`)
    if (filters.invert !== IDENTITY.invert) filterParts.push(`invert(${filters.invert}%)`)
    if (filters.opacity !== IDENTITY.opacity) filterParts.push(`opacity(${filters.opacity}%)`)
    if (filters.saturate !== IDENTITY.saturate) filterParts.push(`saturate(${filters.saturate}%)`)
    if (filters.sepia !== IDENTITY.sepia) filterParts.push(`sepia(${filters.sepia}%)`)
    const filterString = filterParts.length ? filterParts.join(' ') : 'none'

    const handleFile = (files) => {
        if (!files[0]) return
        if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current)
        const url = URL.createObjectURL(files[0])
        imageUrlRef.current = url
        setImage(url)
        setDownloadError('')
    }

    const clearImage = () => {
        if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current)
        imageUrlRef.current = null
        setImage(null)
        setDownloadError('')
    }

    const reset = () => setFilters({ ...IDENTITY })

    const downloadFiltered = () => {
        if (!image) return
        setDownloadError('')
        const img = new Image()
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas')
                canvas.width = img.naturalWidth
                canvas.height = img.naturalHeight
                const ctx = canvas.getContext('2d')
                if ('filter' in ctx) {
                    ctx.filter = filterString === 'none' ? 'none' : filterString
                } else if (filterString !== 'none') {
                    setDownloadError('Your browser cannot bake CSS filters into downloads (Canvas filter is unsupported). The CSS snippet below still works on websites.')
                    return
                }
                ctx.drawImage(img, 0, 0)
                const link = document.createElement('a')
                link.download = 'filtered-image.png'
                link.href = canvas.toDataURL('image/png')
                link.click()
            } catch {
                setDownloadError('Could not export the filtered image in this browser.')
            }
        }
        img.onerror = () => setDownloadError('Could not load the image for export.')
        img.src = image
    }

    return (
        <ToolLayout title="CSS Filters" description="Apply CSS filters to images and generate code.">
            <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-8">

                <div className="flex-1 space-y-4">
                    {!image ? (
                        <FileDropZone onFiles={handleFile} accept="image/*" hint="Upload to experiment" />
                    ) : (
                        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-slate-900 border border-slate-700 group">
                            <img
                                src={image}
                                className="max-w-full mx-auto"
                                style={{ filter: filterString }}
                                alt="Preview"
                            />
                            <button onClick={clearImage} aria-label="Remove image" className="absolute top-4 right-4 bg-black/50 text-white rounded-full p-2 hover:bg-destructive"><X className="w-4 h-4" /></button>
                        </div>
                    )}

                    {downloadError && (
                        <p role="alert" className="rounded-2xl bg-destructive/10 text-destructive p-4 text-sm font-bold">{downloadError}</p>
                    )}

                    <div className="bg-slate-900 rounded-2xl p-4 flex items-center justify-between gap-3">
                        <code className="text-green-400 text-xs font-mono break-all">{`filter: ${filterString};`}</code>
                        <button
                            onClick={() => copy(`filter: ${filterString};`)}
                            aria-label={copied ? 'CSS filter copied' : 'Copy CSS filter'}
                            className="text-muted-foreground hover:text-white shrink-0"
                        >
                            {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                        </button>
                    </div>

                    {image && (
                        <button
                            onClick={downloadFiltered}
                            className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90"
                        >
                            <Download className="w-4 h-4" /> Download Filtered Image (PNG)
                        </button>
                    )}
                </div>

                <div className="w-full lg:w-80 bg-card p-6 rounded-3xl shadow-lg border border-border flex flex-col gap-4 h-fit">
                    <div className="flex justify-between items-center">
                        <h3 className="font-bold flex items-center gap-2"><Sliders className="w-4 h-4 text-primary" /> Adjustments</h3>
                        <button onClick={reset} className="text-xs font-bold text-red-500 hover:underline">Reset</button>
                    </div>

                    <FilterSlider label="Blur (px)" value={filters.blur} max={20} onChange={v => setFilters({ ...filters, blur: v })} />
                    <FilterSlider label="Brightness (%)" value={filters.brightness} max={200} onChange={v => setFilters({ ...filters, brightness: v })} />
                    <FilterSlider label="Contrast (%)" value={filters.contrast} max={200} onChange={v => setFilters({ ...filters, contrast: v })} />
                    <FilterSlider label="Grayscale (%)" value={filters.grayscale} max={100} onChange={v => setFilters({ ...filters, grayscale: v })} />
                    <FilterSlider label="Hue Rotate (deg)" value={filters.hueRotate} max={360} onChange={v => setFilters({ ...filters, hueRotate: v })} />
                    <FilterSlider label="Invert (%)" value={filters.invert} max={100} onChange={v => setFilters({ ...filters, invert: v })} />
                    <FilterSlider label="Opacity (%)" value={filters.opacity} max={100} onChange={v => setFilters({ ...filters, opacity: v })} />
                    <FilterSlider label="Saturate (%)" value={filters.saturate} max={200} onChange={v => setFilters({ ...filters, saturate: v })} />
                    <FilterSlider label="Sepia (%)" value={filters.sepia} max={100} onChange={v => setFilters({ ...filters, sepia: v })} />
                </div>

            </div>
        </ToolLayout>
    )
}

function FilterSlider({ label, value, min = 0, max, onChange }) {
    return (
        <div>
            <div className="flex justify-between text-xs font-bold text-muted-foreground mb-1">
                <span>{label}</span>
                <span>{value}</span>
            </div>
            <input
                type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))}
                className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer accent-primary"
            />
        </div>
    )
}
