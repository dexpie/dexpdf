import * as pdfjsLib from 'pdfjs-dist'

// Version the worker URL so a browser never reuses a stale worker from an
// older build (service-worker precache, HTTP cache, or an old tab). The
// query also bypasses the PWA precache route, which cannot match it.
export const PDF_WORKER_URL = `/pdfjs/pdf.worker.min.mjs?v=${pdfjsLib.version}`

export const configurePdfWorker = () => {
    try {
        if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
            pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL
        }
    } catch (e) {
        console.warn('Failed to configure PDF worker:', e)
    }
}

// pdfjs reports a failed worker download as "Setting up fake worker failed:
// Failed to fetch dynamically imported module". That raw text means nothing
// to users, so tools can map it to one clear, actionable sentence.
export const isPdfEngineLoadError = (error) => {
    const message = String(error?.message || error || '')
    return /fake worker|dynamically imported module|workerSrc|Setting up fake worker/i.test(message)
}

export const describePdfError = (error, fallback = 'Could not open this PDF.') => {
    if (isPdfEngineLoadError(error)) {
        return 'The PDF engine did not load. Refresh the page, then try again.'
    }
    const message = String(error?.message || '').trim()
    return message ? `${fallback} ${message}` : fallback
}
