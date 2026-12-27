import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Upload, FileText, Image, FileSpreadsheet, File, CheckCircle2 } from 'lucide-react'
import { takeStagedFiles, STAGED_FILES_EVENT } from '../../utils/stagedFiles'

/**
 * Get appropriate icon based on file type accept attribute
 * @param {string} accept - MIME type accept string
 * @returns {React.Component} Icon component
 */
function getFileIcon(accept) {
  if (!accept) return File
  if (accept.includes('pdf')) return FileText
  if (accept.includes('image')) return Image
  if (accept.includes('spreadsheet') || accept.includes('excel') || accept.includes('.xlsx') || accept.includes('.csv')) return FileSpreadsheet
  return File
}

/**
 * Extract file extensions from accept attribute
 * @param {string} accept - MIME type accept string
 * @returns {string[]|null} Array of extensions or null
 */
function getAcceptExtensions(accept) {
  if (!accept) return null

  const parts = accept.split(',').map(s => s.trim().toLowerCase())
  let exts = []
  const mimeExtensions = {
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
    'text/csv': ['.csv'],
    'text/html': ['.html', '.htm'],
    'application/json': ['.json'],
    'text/markdown': ['.md'],
    'text/plain': ['.txt'],
    'audio/*': ['.mp3', '.wav', '.ogg', '.m4a'],
    'video/*': ['.mp4', '.webm', '.mov'],
  }

  parts.forEach(part => {
    if (part === 'application/pdf') exts.push('.pdf')
    else if (part === 'image/*') exts.push('.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg')
    else if (part.startsWith('.')) exts.push(part)
    else if (mimeExtensions[part]) exts.push(...mimeExtensions[part])
  })

  return exts.length > 0 ? [...new Set(exts)] : null
}

/**
 * FileDropZone - Drag and drop file upload component
 * Provides visual feedback for file drag/drop and validates file types/sizes
 * @param {Object} props
 * @param {Function} props.onFiles - Callback when files are selected
 * @param {string} props.accept - Accepted MIME types (default: application/pdf)
 * @param {boolean} props.multiple - Allow multiple files (default: false)
 * @param {boolean} props.disabled - Disable the dropzone
 * @param {string} props.hint - Helper text to display
 * @param {number} props.maxSizeMB - Max file size in MB (default: 50)
 */
export default function FileDropZone({
  onFiles,
  onChange,
  accept = 'application/pdf',
  multiple = false,
  disabled = false,
  hint,
  maxSizeMB = 50,
  title,
  subtitle,
  icon
}) {
  const { t } = useTranslation()
  const [isDragOver, setIsDragOver] = useState(false)
  const [validationError, setValidationError] = useState('')
  const [stagedNotice, setStagedNotice] = useState('')
  const dragCounterRef = useRef(0)
  const inputRef = useRef(null)

  const FileIcon = getFileIcon(accept)
  const acceptExtensions = getAcceptExtensions(accept)
  const notifyFiles = (validFiles) => {
    const callback = onFiles || onChange
    if (typeof callback === 'function') callback(validFiles)
  }

  /**
   * Validate files against size and type requirements
   * @param {FileList} files - Files to validate
   * @returns {File[]|null} Valid files or null if invalid
   */
  const validateFiles = (files) => {
    setValidationError('')
    const validFiles = []
    const seen = new Set()

    for (const file of Array.from(files || [])) {
      const identity = `${file.name}:${file.size}:${file.lastModified}`
      if (seen.has(identity)) continue
      seen.add(identity)

      // Check file size
      if (file.size > maxSizeMB * 1024 * 1024) {
        setValidationError(`File "${file.name}" exceeds ${maxSizeMB}MB limit.`)
        return null
      }

      // Check file extension
      if (acceptExtensions) {
        const ext = '.' + file.name.split('.').pop().toLowerCase()
        if (!acceptExtensions.includes(ext)) {
          setValidationError(`"${file.name}" is not a supported file type. Expected: ${acceptExtensions.join(', ')}`)
          return null
        }
      }

      validFiles.push(file)
    }
    if (validFiles.length === 0) {
      setValidationError('Please choose at least one supported file.')
      return null
    }
    return multiple ? validFiles : [validFiles[0]]
  }

  // Pick up files dropped anywhere on the site (GlobalDropZone handoff):
  // on mount after navigation, or live when the route did not change.
  useEffect(() => {
    const consumeStaged = () => {
      if (disabled) return
      const staged = takeStagedFiles()
      if (!staged || staged.length === 0) return
      const validFiles = validateFiles(staged)
      if (validFiles) {
        notifyFiles(validFiles)
        setStagedNotice(`Added ${validFiles.length} file${validFiles.length === 1 ? '' : 's'} from your drop.`)
      }
    }
    consumeStaged()
    window.addEventListener(STAGED_FILES_EVENT, consumeStaged)
    return () => window.removeEventListener(STAGED_FILES_EVENT, consumeStaged)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled) setIsDragOver(true)
  }

  const handleDragEnter = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (disabled) return
    dragCounterRef.current += 1
    setIsDragOver(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1)
    if (dragCounterRef.current === 0) setIsDragOver(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current = 0
    setIsDragOver(false)

    if (disabled) return

    const files = e.dataTransfer.files
    const validFiles = validateFiles(files)
    if (validFiles) {
      notifyFiles(validFiles)
    }
  }

  const handleFileSelect = (e) => {
    const files = e.target.files
    const validFiles = validateFiles(files)
    if (validFiles) {
      notifyFiles(validFiles)
    }
    e.target.value = ''
  }

  const handleClick = () => {
    if (!disabled) inputRef.current?.click()
  }

  return (
    <div className="w-full">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-label={title || 'Choose a file'}
        onClick={handleClick}
        onKeyDown={event => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            handleClick()
          }
        }}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative cursor-pointer
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background
          rounded-xl p-8
          transition-all duration-200
          flex flex-col items-center justify-center
          gap-4 text-center
          ${disabled
            ? 'border border-border bg-muted/30 cursor-not-allowed opacity-60'
            : isDragOver
              ? 'boundary-box bg-primary/5 scale-[1.01]'
              : 'glass-subtle hover:border-primary/40'
          }
        `}
      >
        {!isDragOver && !disabled && (
          <span className="pointer-events-none absolute inset-1.5 rounded-lg border border-dashed border-[hsl(var(--hairline)/0.4)]" />
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleFileSelect}
          disabled={disabled}
          className="hidden"
        />

        <div className={`
          w-14 h-14 rounded-xl flex items-center justify-center
          transition-colors duration-200
          ${isDragOver ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'}
        `}>
          {icon || <Upload className="w-6 h-6" />}
        </div>

        <div>
          <p className="font-semibold text-foreground mb-1">
            {isDragOver ? 'Drop files here' : title || 'Drag & drop your file here'}
          </p>
          <p className="text-muted-foreground text-sm">
            {subtitle || <>or <span className="text-primary font-medium hover:underline">browse</span> to choose</>}
          </p>
        </div>

        <div className="flex items-center gap-2 text-muted-foreground">
          <FileIcon className="w-3.5 h-3.5" />
          <span className="font-mono text-[11px] uppercase tracking-wide">
            {acceptExtensions ? acceptExtensions.join(', ') : 'All files'}
            {maxSizeMB && ` · max ${maxSizeMB}MB`}
          </span>
        </div>
      </div>

      {stagedNotice && !validationError && (
        <p role="status" className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold text-green-700 dark:text-green-400 text-center">
          <CheckCircle2 className="w-3.5 h-3.5" /> {stagedNotice}
        </p>
      )}

      {hint && !validationError && (
        <p className="text-xs text-muted-foreground mt-2 text-center">{hint}</p>
      )}

      {validationError && (
        <p role="alert" className="text-xs text-destructive mt-2 text-center bg-destructive/10 p-2 rounded-lg">
          {validationError}
        </p>
      )}
    </div>
  )
}
