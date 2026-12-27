import React, { useState, useRef, useEffect } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import FileDropZone from '../components/common/FileDropZone'
import { AlertTriangle, Download } from 'lucide-react'

// Wraps text to lines that fit maxWidth at the current font, shrinking the
// font first if a single word is still too wide.
function layoutMemeText(ctx, text, maxWidth, startSize) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean)
    if (!words.length) return { lines: [], fontSize: startSize }

    let fontSize = startSize
    const setFont = () => { ctx.font = `bold ${fontSize}px Impact, "Arial Black", sans-serif` }
    setFont()
    const longestWord = words.reduce((a, b) => (ctx.measureText(b).width > ctx.measureText(a).width ? b : a), words[0])
    while (ctx.measureText(longestWord).width > maxWidth && fontSize > 8) {
        fontSize = Math.floor(fontSize * 0.9)
        setFont()
    }

    const lines = []
    let current = ''
    for (const word of words) {
        const trial = current ? `${current} ${word}` : word
        if (current && ctx.measureText(trial).width > maxWidth) {
            lines.push(current)
            current = word
        } else {
            current = trial
        }
    }
    if (current) lines.push(current)
    return { lines, fontSize }
}

function drawMemeBlock(ctx, text, width, height, position) {
    if (!String(text || '').trim()) return
    const { lines, fontSize } = layoutMemeText(ctx, text, width * 0.9, Math.max(12, width / 10))
    const lineHeight = fontSize * 1.15
    ctx.font = `bold ${fontSize}px Impact, "Arial Black", sans-serif`
    ctx.lineWidth = Math.max(1, fontSize / 8)

    lines.forEach((line, index) => {
        let y
        if (position === 'top') {
            y = height * 0.04 + index * lineHeight
            ctx.textBaseline = 'top'
        } else {
            y = height * 0.96 - (lines.length - 1 - index) * lineHeight
            ctx.textBaseline = 'bottom'
        }
        ctx.strokeText(line, width / 2, y)
        ctx.fillText(line, width / 2, y)
    })
}

export default function MemeGeneratorTool() {
    const [image, setImage] = useState(null)
    const [error, setError] = useState('')
    const [topText, setTopText] = useState('TOP TEXT')
    const [bottomText, setBottomText] = useState('BOTTOM TEXT')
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
        const img = new Image()
        img.onload = () => {
            setError('')
            setImage(img)
        }
        img.onerror = () => setError('This file could not be loaded as an image. Try a PNG or JPEG.')
        img.src = url
    }

    const clearImage = () => {
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
        urlRef.current = ''
        setImage(null)
    }

    useEffect(() => {
        if (!image || !canvasRef.current) return
        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        canvas.width = image.naturalWidth || image.width
        canvas.height = image.naturalHeight || image.height

        ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
        ctx.fillStyle = 'white'
        ctx.strokeStyle = 'black'
        ctx.textAlign = 'center'

        drawMemeBlock(ctx, topText, canvas.width, canvas.height, 'top')
        drawMemeBlock(ctx, bottomText, canvas.width, canvas.height, 'bottom')
    }, [image, topText, bottomText])

    return (
        <ToolLayout title="Meme Generator" description="Add classic top/bottom text to any image. Long text wraps automatically.">
            {error && (
                <p role="alert" className="mx-auto mb-6 flex max-w-6xl items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                    <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
                </p>
            )}
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8">

                <div className="flex-1 bg-slate-900/5 dark:bg-slate-900/30 min-h-[400px] rounded-3xl flex items-center justify-center overflow-hidden border-2 border-dashed border-[hsl(var(--hairline)/0.4)]">
                    {!image ? (
                        <div className="p-8 w-full"><FileDropZone onFiles={handleFile} accept="image/*" hint="Upload meme template" /></div>
                    ) : (
                        <canvas ref={canvasRef} className="max-w-full max-h-[600px] shadow-xl" />
                    )}
                </div>

                {image && (
                    <div className="w-full md:w-80 bg-card p-6 rounded-3xl shadow-lg border border-border space-y-4 h-fit">
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-muted-foreground uppercase">Top Text</label>
                            <input value={topText} onChange={e => setTopText(e.target.value.toUpperCase())} className="w-full p-3 bg-secondary font-bold border border-border rounded-xl" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-muted-foreground uppercase">Bottom Text</label>
                            <input value={bottomText} onChange={e => setBottomText(e.target.value.toUpperCase())} className="w-full p-3 bg-secondary font-bold border border-border rounded-xl" />
                        </div>

                        <button
                            onClick={() => {
                                const link = document.createElement('a')
                                link.download = 'meme.png'
                                link.href = canvasRef.current.toDataURL()
                                link.click()
                            }}
                            className="w-full py-4 bg-primary text-primary-foreground rounded-xl font-bold hover:opacity-90 shadow-lg active:scale-95 transition-all flex justify-center gap-2"
                        >
                            <Download className="w-5 h-5" /> Download Meme
                        </button>
                        <button onClick={clearImage} className="w-full py-2 text-muted-foreground text-xs font-bold hover:text-destructive">Pick New Image</button>
                    </div>
                )}

            </div>
        </ToolLayout>
    )
}
