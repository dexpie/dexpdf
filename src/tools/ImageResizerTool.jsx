import React, { useEffect, useRef, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { AlertTriangle, ArrowRight, Download, Image as ImageIcon } from 'lucide-react'

const MAX_DIMENSION = 16384
const MAX_PIXELS = 64000000

export default function ImageResizerTool() {
    const [image, setImage] = useState(null)
    const [error, setError] = useState('')
    const [originalSize, setOriginalSize] = useState({ w: 0, h: 0 })
    const [targetSize, setTargetSize] = useState({ w: '', h: '' })
    const [keepRatio, setKeepRatio] = useState(true)
    const canvasRef = useRef(null)
    const urlRef = useRef('')

    const revokeCurrentUrl = () => {
        if (urlRef.current) {
            URL.revokeObjectURL(urlRef.current)
            urlRef.current = ''
        }
    }

    useEffect(() => () => revokeCurrentUrl(), [])

    const handleFile = (files) => {
        if (!files[0]) return
        revokeCurrentUrl()
        const url = URL.createObjectURL(files[0])
        urlRef.current = url
        const img = new Image()
        img.onload = () => {
            const w = img.naturalWidth || img.width
            const h = img.naturalHeight || img.height
            if (!w || !h) {
                setError('Could not read this image dimensions. Try a PNG, JPEG, or WebP file.')
                revokeCurrentUrl()
                return
            }
            setError('')
            setOriginalSize({ w, h })
            setTargetSize({ w: String(w), h: String(h) })
            setImage(img)
        }
        img.onerror = () => {
            setError('This file could not be loaded as an image. Try a PNG, JPEG, or WebP file.')
            revokeCurrentUrl()
        }
        img.src = url
    }

    const handleResize = (dim, raw) => {
        const parsed = raw === '' ? NaN : Number(raw)
        const next = { ...targetSize, [dim]: raw }
        if (keepRatio && originalSize.w > 0 && Number.isFinite(parsed) && parsed > 0) {
            const ratio = originalSize.w / originalSize.h
            if (dim === 'w') next.h = String(Math.max(1, Math.round(parsed / ratio)))
            if (dim === 'h') next.w = String(Math.max(1, Math.round(parsed * ratio)))
        }
        setTargetSize(next)
    }

    const targetW = Number(targetSize.w)
    const targetH = Number(targetSize.h)
    const invalidReason = (() => {
        if (!image) return ''
        if (!Number.isInteger(targetW) || !Number.isInteger(targetH) || targetW < 1 || targetH < 1) {
            return 'Enter whole-number width and height of at least 1.'
        }
        if (targetW > MAX_DIMENSION || targetH > MAX_DIMENSION) {
            return `Each side must be at most ${MAX_DIMENSION.toLocaleString()} px.`
        }
        if (targetW * targetH > MAX_PIXELS) {
            return 'That is over 64 megapixels - browsers may refuse to export it. Reduce the size.'
        }
        return ''
    })()

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas || !image || invalidReason) return
        canvas.width = targetW
        canvas.height = targetH
        const ctx = canvas.getContext('2d')
        ctx.clearRect(0, 0, targetW, targetH)
        ctx.drawImage(image, 0, 0, targetW, targetH)
    }, [image, targetW, targetH, invalidReason])

    const download = () => {
        const canvas = canvasRef.current
        if (!canvas || !image || invalidReason) return
        const a = document.createElement('a')
        a.download = `resized-${targetW}x${targetH}.png`
        a.href = canvas.toDataURL('image/png')
        a.click()
    }

    const removeImage = () => {
        revokeCurrentUrl()
        setImage(null)
        setError('')
    }

    const preset = (scale) => {
        if (!originalSize.w) return
        handleResize('w', String(Math.max(1, Math.round(originalSize.w * scale))))
    }

    return (
        <ToolLayout title="Image Resizer" description="Resize images quickly without uploading to server.">
            <div className="max-w-4xl mx-auto space-y-8">

                {error && (
                    <p role="alert" className="flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                        <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
                    </p>
                )}

                {!image ? (
                    <FileDropZone onFiles={handleFile} accept="image/*" hint="Upload image to resize" />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                        <div className="bg-card p-6 rounded-3xl shadow border border-border flex flex-col items-center">
                            <h3 className="font-bold text-muted-foreground mb-4">Resized Preview</h3>
                            <canvas ref={canvasRef} className="max-w-full h-auto max-h-64 object-contain rounded" />
                            <p className="mt-2 text-xs text-muted-foreground font-bold">
                                {originalSize.w} x {originalSize.h} <ArrowRight className="inline w-3 h-3" /> {targetSize.w || '?'} x {targetSize.h || '?'}
                            </p>
                            <button onClick={removeImage} className="mt-4 text-destructive text-sm font-bold hover:underline">Remove</button>
                        </div>

                        <div className="bg-card p-6 rounded-3xl shadow border border-border space-y-6">
                            <h3 className="font-bold text-foreground text-lg flex items-center gap-2">
                                <ImageIcon className="w-5 h-5 text-primary" /> Resize Options
                            </h3>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-muted-foreground uppercase">Width (px)</label>
                                    <input
                                        type="number" min="1" value={targetSize.w} onChange={e => handleResize('w', e.target.value)}
                                        className="w-full p-3 bg-secondary rounded-xl font-bold"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-muted-foreground uppercase">Height (px)</label>
                                    <input
                                        type="number" min="1" value={targetSize.h} onChange={e => handleResize('h', e.target.value)}
                                        className="w-full p-3 bg-secondary rounded-xl font-bold"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {[0.25, 0.5, 0.75, 2].map(scale => (
                                    <button
                                        key={scale}
                                        onClick={() => preset(scale)}
                                        className="px-3 py-1.5 bg-secondary rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground"
                                    >
                                        {Math.round(scale * 100)}%
                                    </button>
                                ))}
                                <button onClick={() => { setTargetSize({ w: String(originalSize.w), h: String(originalSize.h) }) }} className="px-3 py-1.5 bg-secondary rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground">
                                    Original
                                </button>
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox" checked={keepRatio} onChange={e => setKeepRatio(e.target.checked)}
                                    className="w-5 h-5 rounded accent-primary"
                                />
                                <span className="text-sm font-bold text-muted-foreground">Maintain Aspect Ratio</span>
                            </label>

                            {invalidReason && (
                                <p role="alert" className="text-sm font-bold text-destructive bg-destructive/10 rounded-xl px-4 py-3">{invalidReason}</p>
                            )}

                            <button
                                onClick={download}
                                disabled={!!invalidReason}
                                className="w-full py-4 bg-primary text-primary-foreground rounded-xl font-bold shadow-lg hover:opacity-90 active:scale-95 transition-all flex justify-center items-center gap-2 disabled:opacity-50"
                            >
                                <Download className="w-5 h-5" /> Download Resized PNG
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </ToolLayout>
    )
}
