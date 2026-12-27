import React, { useEffect, useRef, useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { X } from 'lucide-react'

// 4x5 color matrices applied per-pixel on a canvas (works in every browser,
// unlike SVG url() filters which Safari ignores on HTML elements).
const FILTERS = {
    normal: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    protanopia: [0.567, 0.433, 0, 0, 0, 0.558, 0.442, 0, 0, 0, 0, 0.242, 0.758, 0, 0, 0, 0, 0, 1, 0],
    deuteranopia: [0.625, 0.375, 0, 0, 0, 0.7, 0.3, 0, 0, 0, 0, 0.3, 0.7, 0, 0, 0, 0, 0, 1, 0],
    tritanopia: [0.95, 0.05, 0, 0, 0, 0, 0.433, 0.567, 0, 0, 0, 0.475, 0.525, 0, 0, 0, 0, 0, 1, 0],
    achromatopsia: [0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0, 0, 0, 1, 0],
}

const LABELS = {
    normal: 'Standard Vision',
    protanopia: 'Red-Blindness (Protanopia)',
    deuteranopia: 'Green-Blindness (Deuteranopia)',
    tritanopia: 'Blue-Blindness (Tritanopia)',
    achromatopsia: 'Monochromacy (Achromatopsia)',
}

const MAX_DIM = 1600

function applyMatrix(imageData, m) {
    const data = imageData.data
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        const a = data[i + 3]
        data[i] = m[0] * r + m[1] * g + m[2] * b + m[3] * a + m[4] * 255
        data[i + 1] = m[5] * r + m[6] * g + m[7] * b + m[8] * a + m[9] * 255
        data[i + 2] = m[10] * r + m[11] * g + m[12] * b + m[13] * a + m[14] * 255
        data[i + 3] = m[15] * r + m[16] * g + m[17] * b + m[18] * a + m[19] * 255
    }
}

export default function BlindnessSimulatorTool() {
    const [imageUrl, setImageUrl] = useState(null)
    const [type, setType] = useState('normal')
    const [failed, setFailed] = useState(false)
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
        setFailed(false)
        setImageUrl(url)
    }

    const removeImage = () => {
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
        urlRef.current = ''
        setImageUrl(null)
    }

    useEffect(() => {
        if (!imageUrl || !canvasRef.current) return
        let cancelled = false
        const img = new Image()
        img.onload = () => {
            if (cancelled || !canvasRef.current) return
            const canvas = canvasRef.current
            const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight, 1))
            canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
            canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
            const ctx = canvas.getContext('2d', { willReadFrequently: true })
            if (!ctx) return
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
            if (type !== 'normal') {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
                applyMatrix(imageData, FILTERS[type])
                ctx.putImageData(imageData, 0, 0)
            }
        }
        img.onerror = () => { if (!cancelled) setFailed(true) }
        img.src = imageUrl
        return () => { cancelled = true }
    }, [imageUrl, type])

    return (
        <ToolLayout title="Blindness Simulator" description="See the world through colorblind eyes. Preview is downscaled to at most 1600px for speed.">
            <div className="max-w-6xl mx-auto flex flex-col gap-8">

                {/* Toolbar */}
                <div className="bg-card p-2 rounded-2xl shadow-lg border border-border flex flex-wrap justify-center gap-2">
                    {Object.keys(FILTERS).map(k => (
                        <button
                            key={k}
                            onClick={() => setType(k)}
                            aria-pressed={type === k}
                            className={`px-4 py-2 rounded-xl font-bold capitalize transition-all ${type === k ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-secondary hover:text-foreground'
                                }`}
                        >
                            {k}
                        </button>
                    ))}
                </div>

                {/* Viewport */}
                <div className="flex-1 bg-slate-900/5 dark:bg-slate-900/30 rounded-3xl min-h-[400px] flex flex-col items-center justify-center border-2 border-dashed border-border p-6 gap-6 relative">
                    {!imageUrl ? (
                        <div className="w-full h-full p-2">
                            <FileDropZone onFiles={handleFile} accept="image/*" hint="Upload design to test" />
                        </div>
                    ) : failed ? (
                        <p role="alert" className="font-bold text-destructive">This file could not be loaded as an image.</p>
                    ) : (
                        <>
                            <div className="relative">
                                <canvas ref={canvasRef} className="max-w-full max-h-[60vh] w-auto h-auto rounded-xl shadow-2xl" />
                                <button
                                    onClick={removeImage}
                                    aria-label="Remove image"
                                    className="absolute top-4 right-4 bg-card/90 backdrop-blur p-2 rounded-full text-muted-foreground hover:text-destructive shadow-lg"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="text-center">
                                <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">Original</div>
                                <img src={imageUrl} alt="Original" className="max-h-28 w-auto rounded-lg shadow" />
                            </div>
                        </>
                    )}
                </div>

                <div className="text-center text-muted-foreground text-sm font-bold">
                    {LABELS[type]}
                </div>

            </div>
        </ToolLayout>
    )
}
