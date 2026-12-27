import React, { useEffect, useRef, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { Check, Pipette, Copy, X } from 'lucide-react'
import { useCopied } from '../hooks/useCopied'

const MAX_CANVAS_DIM = 2048

function CopyColorButton({ text, label }) {
    const { copied, copy } = useCopied()
    return (
        <button
            onClick={() => copy(text)}
            aria-label={copied ? `${label} copied` : `Copy ${label}`}
            className="text-primary"
        >
            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
        </button>
    )
}

export default function ImageColorPickerTool() {
    const [image, setImage] = useState(null)
    const [color, setColor] = useState({ hex: '#ffffff', r: 255, g: 255, b: 255 })
    const canvasRef = useRef(null)
    const urlRef = useRef('')

    useEffect(() => () => {
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }, [])

    const handleFile = (files) => {
        if (!files[0]) return
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
        const url = URL.createObjectURL(files[0])
        urlRef.current = url
        setImage(url)
    }

    const removeImage = () => {
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
        urlRef.current = ''
        setImage(null)
    }

    const pickAt = (clientX, clientY) => {
        const canvas = canvasRef.current
        if (!canvas || !image) return
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return
        const rect = canvas.getBoundingClientRect()
        if (!rect.width || !rect.height) return

        const x = Math.min(canvas.width - 1, Math.max(0, Math.floor((clientX - rect.left) * (canvas.width / rect.width))))
        const y = Math.min(canvas.height - 1, Math.max(0, Math.floor((clientY - rect.top) * (canvas.height / rect.height))))

        const px = ctx.getImageData(x, y, 1, 1).data
        const hex = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('')
        setColor({ hex, r: px[0], g: px[1], b: px[2] })
    }

    const handlePointer = (e) => pickAt(e.clientX, e.clientY)

    const handleImageLoad = (e) => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return
        const img = e.target

        // Cap the working canvas so huge photos stay responsive to hover.
        const scale = Math.min(1, MAX_CANVAS_DIM / Math.max(img.naturalWidth, img.naturalHeight, 1))
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    }

    const luminance = (0.299 * color.r + 0.587 * color.g + 0.114 * color.b) / 255
    const onColorTextClass = luminance > 0.6 ? 'text-slate-900' : 'text-white'

    return (
        <ToolLayout title="Image Color Picker" description="Extract colors from any image.">
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8">

                {/* Image Area */}
                <div className="flex-1">
                    {!image ? (
                        <FileDropZone onFiles={handleFile} accept="image/*" hint="Upload image to pick colors" />
                    ) : (
                        <div className="bg-card p-4 rounded-3xl shadow-lg border border-border overflow-hidden relative group">
                            <canvas
                                ref={canvasRef}
                                className="w-full h-auto rounded-xl cursor-crosshair shadow-inner touch-manipulation"
                                onMouseMove={handlePointer}
                                onClick={handlePointer}
                                onTouchStart={(e) => {
                                    const touch = e.touches[0]
                                    if (touch) pickAt(touch.clientX, touch.clientY)
                                }}
                            />
                            <img
                                src={image}
                                alt="Source"
                                onLoad={handleImageLoad}
                                className="hidden"
                            />

                            <button
                                onClick={removeImage}
                                aria-label="Remove image"
                                className="absolute top-6 right-6 p-2 bg-card/90 backdrop-blur text-muted-foreground rounded-full shadow-lg hover:text-destructive transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    )}
                </div>

                {/* Color Display */}
                <div className="w-full md:w-80 flex flex-col gap-4">
                    <div
                        className={`h-40 rounded-3xl shadow-xl border-4 border-white dark:border-card flex flex-col justify-center items-center transition-colors ${onColorTextClass}`}
                        style={{ backgroundColor: color.hex }}
                    >
                        <Pipette className="w-8 h-8 mb-2" />
                        <div className="font-mono font-black text-2xl uppercase">{color.hex}</div>
                    </div>

                    <div className="bg-card p-6 rounded-3xl shadow-lg border border-border space-y-4">
                        <div className="flex justify-between items-center">
                            <span className="font-bold text-muted-foreground">HEX</span>
                            <div className="flex items-center gap-2">
                                <span className="font-mono bg-secondary px-2 py-1 rounded text-foreground uppercase">{color.hex}</span>
                                <CopyColorButton text={color.hex} label="HEX color" />
                            </div>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="font-bold text-muted-foreground">RGB</span>
                            <div className="flex items-center gap-2">
                                <span className="font-mono bg-secondary px-2 py-1 rounded text-foreground">{color.r}, {color.g}, {color.b}</span>
                                <CopyColorButton text={`rgb(${color.r}, ${color.g}, ${color.b})`} label="RGB color" />
                            </div>
                        </div>
                    </div>

                    <div className="bg-primary/10 p-4 rounded-2xl text-primary text-sm font-bold border border-primary/20 text-center">
                        Hover, tap, or click the image to pick a color.
                    </div>
                </div>

            </div>
        </ToolLayout>
    )
}
