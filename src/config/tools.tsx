import {
  Zap, Layers, Scissors, Download, FileText, LayoutTemplate, FileOutput, PenTool, FileImage, Image, FileSignature, RefreshCcw, Unlock, Lock, Type, FileSpreadsheet, BrainCircuit, Wand2, ShieldAlert, Eraser, Camera, GitCompare, FileInput, ClipboardList, CheckCircle, FileCheck, Images, FolderOutput, AlignLeft, AlignCenter, AlignRight, FileType, Monitor, FileCode, BookOpen, FileText as FileTextIcon, Table, FileJson, FileCode2, Contrast, QrCode,
  Wrench, Info, ListOrdered, GraduationCap, Scaling, SlidersHorizontal, Pipette, Eye, Regex, CaseUpper, BarChart3, Link2, EyeOff, Volume2, KeyRound, Braces, Binary, Hash, Fingerprint, Barcode, Bug, CalendarClock, Database, ArrowLeftRight, Code, Minimize2, Paintbrush, Keyboard, MonitorSmartphone, Tag, Link, Percent, Network, Globe, Radar, Gauge, Cpu, Wifi, BatteryCharging, Calculator, Ruler, Sigma, Dices, TrendingUp, Landmark, PiggyBank, Wallet, BadgePercent, CalendarDays, Timer, Hourglass, Compass, History, Music, MousePointerClick, Command, Shuffle, Laugh, Palette, PaintBucket
} from 'lucide-react'

/**
 * Tool categories for filtering
 */
export const CATEGORIES = [
  { id: 'all', label: 'All Tools' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'security', label: 'Security' },
  { id: 'create', label: 'Create' },
  { id: 'utilities', label: 'Utilities' },
]

/**
 * All available PDF tools with metadata
 * Each tool has: id, category, title, description, icon, color, href
 */
export const TOOLS = [
  // ── Organize PDF ──
  { id: 'merge', category: 'organize', title: "Merge PDF", description: "Combine multiple PDFs into one.", icon: Layers, color: "text-red-500", iconBg: "bg-red-50", href: "/merge" },
  { id: 'split', category: 'organize', title: "Split PDF", description: "Separate pages or extract ranges.", icon: Scissors, color: "text-red-500", iconBg: "bg-red-50", href: "/split" },
  { id: 'compress', category: 'organize', title: "Compress PDF", description: "Raster-compress pages with adjustable quality.", icon: Download, color: "text-green-500", iconBg: "bg-green-50", href: "/compress" },
  { id: 'organize', category: 'organize', title: "Organize Pages", description: "Sort, add and delete pages.", icon: Layers, color: "text-red-500", iconBg: "bg-red-50", href: "/organize" },
  { id: 'edit', category: 'organize', title: "Edit PDF", description: "Add text, shapes, images.", icon: PenTool, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/edit" },
  { id: 'rotate', category: 'organize', title: "Rotate PDF", description: "Fix page orientation.", icon: RefreshCcw, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/rotate" },
  { id: 'crop-pdf', category: 'organize', title: "Crop PDF", description: "Trim margins and content area.", icon: Scissors, color: "text-orange-500", iconBg: "bg-orange-50", href: "/crop-pdf" },
  { id: 'pagenums', category: 'organize', title: "Page Numbers", description: "Add page numbers to PDF.", icon: Type, color: "text-red-500", iconBg: "bg-red-50", href: "/pagenums" },
  { id: 'watermark', category: 'organize', title: "Watermark", description: "Stamp text or image on PDF.", icon: FileImage, color: "text-red-500", iconBg: "bg-red-50", href: "/watermark" },
  { id: 'repair', category: 'organize', title: "Normalize PDF", description: "Rebuild readable PDF structure.", icon: Zap, color: "text-gray-500", iconBg: "bg-gray-50", href: "/repair" },
  { id: 'flatten', category: 'organize', title: "Flatten PDF", description: "Convert editable content to flat.", icon: Layers, color: "text-purple-500", iconBg: "bg-purple-50", href: "/flatten" },
  { id: 'redact', category: 'organize', title: "Redact PDF", description: "Blackout sensitive text.", icon: ShieldAlert, color: "text-red-500", iconBg: "bg-red-50", href: "/redact" },
  { id: 'compare-pdf', category: 'organize', title: "Visual PDF Compare", description: "Overlay or view matching pages side by side.", icon: GitCompare, color: "text-pink-500", iconBg: "bg-pink-50", href: "/compare-pdf" },
  { id: 'scrub', category: 'organize', title: "Scrub Metadata", description: "Clear standard PDF metadata fields.", icon: Eraser, color: "text-gray-500", iconBg: "bg-gray-50", href: "/scrub" },
  { id: 'form-filler', category: 'organize', title: "PDF Form Filler", description: "Fill out PDF forms easily.", icon: ClipboardList, color: "text-blue-500", iconBg: "bg-blue-50", href: "/form-filler" },
{ id: 'pdf-validator', category: 'organize', title: "Basic PDF Check", description: "Run structural checks and normalize readable PDFs.", icon: FileCheck, color: "text-green-500", iconBg: "bg-green-50", href: "/pdf-validator" },
{ id: 'batch-pdf', category: 'organize', title: "Batch PDF", description: "Compress, merge, convert multiple PDFs at once.", icon: FolderOutput, color: "text-cyan-500", iconBg: "bg-cyan-50", href: "/batch-pdf" },
{ id: 'pipeline', category: 'organize', title: "Batch Pipeline", description: "Compress, merge, and protect PDFs in one local run.", icon: Layers, color: "text-emerald-500", iconBg: "bg-emerald-50", href: "/pipeline" },
{ id: 'header-footer', category: 'organize', title: "Header & Footer", description: "Add header or footer to PDF pages.", icon: AlignCenter, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/header-footer" },
{ id: 'pdf-optimize', category: 'organize', title: "Optimize PDF Structure", description: "Rebuild object structure and optionally clear metadata.", icon: Zap, color: "text-orange-500", iconBg: "bg-orange-50", href: "/pdf-optimize" },

  // ── Convert ──
  { id: 'pdf2word', category: 'convert', title: "PDF to Word", description: "Convert PDF to editable DOCX.", icon: FileText, color: "text-blue-500", iconBg: "bg-blue-50", href: "/pdf2word" },
  { id: 'word2pdf', category: 'convert', title: "DOCX to PDF", description: "Render DOCX content into PDF pages.", icon: FileOutput, color: "text-blue-500", iconBg: "bg-blue-50", href: "/word2pdf" },
  { id: 'pdf2excel', category: 'convert', title: "PDF Table to CSV", description: "Heuristically extract aligned table text to CSV.", icon: FileSpreadsheet, color: "text-green-500", iconBg: "bg-green-50", href: "/pdf2excel" },
  { id: 'excel2pdf', category: 'convert', title: "XLSX to PDF", description: "Render the first XLSX worksheet to PDF.", icon: FileSpreadsheet, color: "text-green-500", iconBg: "bg-green-50", href: "/excel2pdf" },
  { id: 'pdf2ppt', category: 'convert', title: "PDF to PowerPoint", description: "Place each PDF page as a visual slide.", icon: LayoutTemplate, color: "text-orange-500", iconBg: "bg-orange-50", href: "/pdf2ppt" },
  { id: 'ppt2pdf', category: 'convert', title: "PPTX to PDF", description: "Convert full slides in the cloud or embedded media locally.", icon: LayoutTemplate, color: "text-orange-500", iconBg: "bg-orange-50", href: "/ppt2pdf" },
  { id: 'pdf2imgs', category: 'convert', title: "PDF to JPG", description: "Save pages as images.", icon: FileImage, color: "text-yellow-500", iconBg: "bg-yellow-50", href: "/pdf2imgs" },
{ id: 'pdf2png', category: 'convert', title: "PDF to PNG", description: "Convert PDF pages to PNG images.", icon: Image, color: "text-cyan-500", iconBg: "bg-cyan-50", href: "/pdf2png" },
{ id: 'pdf2webp', category: 'convert', title: "PDF to WebP", description: "Convert PDF to WebP images for web.", icon: Monitor, color: "text-emerald-500", iconBg: "bg-emerald-50", href: "/pdf2webp" },
  { id: 'imgs2pdf', category: 'convert', title: "JPG to PDF", description: "Convert images to PDF.", icon: Image, color: "text-yellow-500", iconBg: "bg-yellow-50", href: "/imgs2pdf" },
  { id: 'html2pdf', category: 'convert', title: "HTML to PDF", description: "Convert webpages to PDF.", icon: FileText, color: "text-gray-500", iconBg: "bg-gray-50", href: "/html2pdf" },
  { id: 'pdf2pdfa', category: 'convert', title: "Archival Metadata Prep", description: "Normalize metadata before formal PDF/A validation.", icon: FileText, color: "text-red-500", iconBg: "bg-red-50", href: "/pdf2pdfa" },
  { id: 'ocr', category: 'convert', title: "OCR (Scan Text)", description: "Extract text from scans, photos, and PDFs in your browser.", icon: FileText, color: "text-blue-500", iconBg: "bg-blue-50", href: "/ocr" },
  { id: 'scan-pdf', category: 'convert', title: "Scan to PDF", description: "Camera photos to PDF.", icon: Camera, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/scan-pdf" },
  { id: 'pdf2text', category: 'convert', title: "PDF to Text", description: "Extract all text from PDF.", icon: FileText, color: "text-slate-500", iconBg: "bg-slate-50", href: "/pdf2text" },
{ id: 'extract-images', category: 'convert', title: "Extract Images", description: "Extract compatible embedded raster images.", icon: Images, color: "text-purple-500", iconBg: "bg-purple-50", href: "/extract-images" },
{ id: 'pdf2html', category: 'convert', title: "PDF to HTML", description: "Extract readable text into semantic HTML.", icon: FileCode, color: "text-orange-500", iconBg: "bg-orange-50", href: "/pdf2html" },
{ id: 'pdf2markdown', category: 'convert', title: "PDF to Markdown", description: "Convert PDF to Markdown format.", icon: FileTextIcon, color: "text-teal-500", iconBg: "bg-teal-50", href: "/pdf2markdown" },
{ id: 'pdf2epub', category: 'convert', title: "PDF to EPUB", description: "Convert PDF to EPUB e-book.", icon: BookOpen, color: "text-violet-500", iconBg: "bg-violet-50", href: "/pdf2epub" },
{ id: 'pdf2json', category: 'convert', title: "PDF to JSON", description: "Extract PDF data to JSON format.", icon: FileJson, color: "text-yellow-500", iconBg: "bg-yellow-50", href: "/pdf2json" },
{ id: 'pdf2csv', category: 'convert', title: "PDF to CSV", description: "Export positioned text items to CSV.", icon: Table, color: "text-green-500", iconBg: "bg-green-50", href: "/pdf2csv" },
{ id: 'pdf2rtf', category: 'convert', title: "PDF to RTF", description: "Convert PDF to Rich Text Format.", icon: FileCode2, color: "text-blue-500", iconBg: "bg-blue-50", href: "/pdf2rtf" },
{ id: 'pdf-grayscale', category: 'organize', title: "PDF Grayscale", description: "Convert PDF to black and white.", icon: Contrast, color: "text-gray-500", iconBg: "bg-gray-50", href: "/pdf-grayscale" },

  // ── Security ──
  { id: 'unlock', category: 'security', title: "Unlock PDF", description: "Remove password from PDF.", icon: Unlock, color: "text-slate-500", iconBg: "bg-slate-50", href: "/unlock" },
  { id: 'protect', category: 'security', title: "Protect PDF", description: "Encrypt with a password.", icon: Lock, color: "text-slate-500", iconBg: "bg-slate-50", href: "/protect" },
  { id: 'signature', category: 'security', title: "Sign PDF", description: "Add electronic signatures.", icon: FileSignature, color: "text-red-500", iconBg: "bg-red-50", href: "/signature" },

  // ── Create ──
  { id: 'invoice-generator', category: 'create', title: "Invoice Generator", description: "Create professional invoices.", icon: FileText, color: "text-blue-500", iconBg: "bg-blue-50", href: "/invoice-generator" },
  { id: 'resume-builder', category: 'create', title: "Resume Builder", description: "Build ATS-friendly resumes.", icon: LayoutTemplate, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/resume-builder" },
  { id: 'certificate-maker', category: 'create', title: "Certificate Maker", description: "Design awards & certificates.", icon: Wand2, color: "text-yellow-500", iconBg: "bg-yellow-50", href: "/certificate-maker" },
  { id: 'chat-pdf', category: 'create', title: "Chat with PDF", description: "Ask questions about a PDF with citations to the matching pages.", icon: BrainCircuit, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/chat-pdf" },
  { id: 'summarize-pdf', category: 'create', title: "AI Summarizer", description: "Summarize long PDFs with your own key, or instantly offline.", icon: BrainCircuit, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/summarize-pdf" },
  { id: 'smart-organize', category: 'create', title: "Smart Organizer", description: "Suggest names and folders from first-page patterns.", icon: Wand2, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/smart-organize" },
  { id: 'translate-pdf', category: 'create', title: "Translate PDF Text", description: "Translate PDF text page by page while keeping its layout.", icon: FileText, color: "text-blue-500", iconBg: "bg-blue-50", href: "/translate-pdf" },
  { id: 'qr-code', category: 'create', title: "QR Code Studio", description: "Create custom QR codes with colors, shapes, and logos.", icon: QrCode, color: "text-emerald-500", iconBg: "bg-emerald-50", href: "/qr-code" },
  { id: 'qr-reader', category: 'create', title: "QR Code Reader", description: "Scan QR codes from camera or image files.", icon: QrCode, color: "text-green-500", iconBg: "bg-green-50", href: "/qr-reader" },

  // ── Organize (more) ──
  { id: 'repair-pdf', category: 'organize', title: "Repair PDF", description: "Rebuild readable PDF structure from damaged files.", icon: Wrench, color: "text-gray-500", iconBg: "bg-gray-50", href: "/repair-pdf" },
  { id: 'annotate', category: 'organize', title: "Annotate PDF", description: "Draw annotations, highlights, and notes on your PDF.", icon: PenTool, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/annotate" },
  { id: 'pdf-info', category: 'organize', title: "PDF Info", description: "Upload a PDF to view basic information (page count, metadata).", icon: Info, color: "text-blue-500", iconBg: "bg-blue-50", href: "/pdf-info" },
  { id: 'reorder', category: 'organize', title: "Reorder Pages", description: "Drag thumbnails to reorder PDF pages, then export the result.", icon: ListOrdered, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/reorder" },

  // ── Convert (more) ──
  { id: 'csv-to-pdf', category: 'convert', title: "CSV to PDF", description: "Convert a CSV table into a printable PDF document.", icon: Table, color: "text-green-500", iconBg: "bg-green-50", href: "/csv-to-pdf" },
  { id: 'excel-to-json', category: 'convert', title: "Excel to JSON", description: "Convert spreadsheet data to JSON.", icon: FileSpreadsheet, color: "text-green-500", iconBg: "bg-green-50", href: "/excel-to-json" },
  { id: 'data-converter', category: 'convert', title: "Data Converter", description: "Convert between CSV and JSON formats.", icon: ArrowLeftRight, color: "text-cyan-500", iconBg: "bg-cyan-50", href: "/data-converter" },
  { id: 'xml-json', category: 'convert', title: "XML to JSON", description: "Convert between XML and JSON formats.", icon: FileCode2, color: "text-orange-500", iconBg: "bg-orange-50", href: "/xml-json" },
  { id: 'yaml-json', category: 'convert', title: "YAML to JSON", description: "Convert between YAML and JSON formats.", icon: FileJson, color: "text-red-500", iconBg: "bg-red-50", href: "/yaml-json" },
  { id: 'image-resizer', category: 'convert', title: "Image Resizer", description: "Resize images quickly without uploading to server.", icon: Scaling, color: "text-cyan-500", iconBg: "bg-cyan-50", href: "/image-resizer" },
  { id: 'image-filter', category: 'convert', title: "CSS Filters", description: "Apply CSS filters to images and generate code.", icon: SlidersHorizontal, color: "text-purple-500", iconBg: "bg-purple-50", href: "/image-filter" },
  { id: 'image-color-picker', category: 'convert', title: "Image Color Picker", description: "Extract colors from any image.", icon: Pipette, color: "text-pink-500", iconBg: "bg-pink-50", href: "/image-color-picker" },
  { id: 'blindness-simulator', category: 'convert', title: "Blindness Simulator", description: "See the world through colorblind eyes.", icon: Eye, color: "text-slate-500", iconBg: "bg-slate-50", href: "/blindness-simulator" },

  // ── Create (more) ──
  { id: 'quiz-generator', category: 'create', title: "Quiz Generator", description: "Turn a PDF into a multiple-choice study quiz.", icon: GraduationCap, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/quiz-generator" },
  { id: 'meme-generator', category: 'create', title: "Meme Generator", description: "Add classic top/bottom text to any image.", icon: Laugh, color: "text-yellow-500", iconBg: "bg-yellow-50", href: "/meme-generator" },
  { id: 'markdown-preview', category: 'create', title: "Markdown Editor", description: "Live markdown editing and preview.", icon: FileCode, color: "text-slate-500", iconBg: "bg-slate-50", href: "/markdown-preview" },
  { id: 'lorem-ipsum', category: 'create', title: "Lorem Ipsum", description: "Generate dummy text for your designs.", icon: AlignLeft, color: "text-gray-500", iconBg: "bg-gray-50", href: "/lorem-ipsum" },
  { id: 'color-contrast', category: 'create', title: "Contrast Checker", description: "Ensure your colors meet WCAG accessibility standards.", icon: Contrast, color: "text-gray-500", iconBg: "bg-gray-50", href: "/color-contrast" },
  { id: 'palette-generator', category: 'create', title: "Palette Generator", description: "Create harmonious color schemes instantly.", icon: Palette, color: "text-pink-500", iconBg: "bg-pink-50", href: "/palette-generator" },
  { id: 'color-converter', category: 'create', title: "Color Converter", description: "Convert between HEX, RGB, HSL, and CMYK.", icon: PaintBucket, color: "text-purple-500", iconBg: "bg-purple-50", href: "/color-converter" },
  { id: 'gradient-generator', category: 'create', title: "Gradient Generator", description: "Create beautiful CSS gradients.", icon: Paintbrush, color: "text-orange-500", iconBg: "bg-orange-50", href: "/gradient-generator" },

  // ── Utilities: text & code ──
  { id: 'text-analyzer', category: 'utilities', title: "Text Analyzer", description: "Count words, characters, and convert text case.", icon: FileText, color: "text-blue-500", iconBg: "bg-blue-50", href: "/text-analyzer" },
  { id: 'text-diff', category: 'utilities', title: "Text Diff", description: "Compare two blocks of text to find differences.", icon: GitCompare, color: "text-pink-500", iconBg: "bg-pink-50", href: "/text-diff" },
  { id: 'regex-tester', category: 'utilities', title: "Regex Tester", description: "Test and debug regular expressions.", icon: Regex, color: "text-red-500", iconBg: "bg-red-50", href: "/regex-tester" },
  { id: 'case-converter', category: 'utilities', title: "Case Converter", description: "Convert text style instantly.", icon: CaseUpper, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/case-converter" },
  { id: 'word-density', category: 'utilities', title: "Word Density", description: "Analyze keyword frequency and stats.", icon: BarChart3, color: "text-cyan-500", iconBg: "bg-cyan-50", href: "/word-density" },
  { id: 'text-cleaner', category: 'utilities', title: "Text Cleaner", description: "Deduplicate, sort, trim, and format lists.", icon: Eraser, color: "text-gray-500", iconBg: "bg-gray-50", href: "/text-cleaner" },
  { id: 'slug-generator', category: 'utilities', title: "Slug Generator", description: "Convert text into SEO-friendly URL slugs.", icon: Link2, color: "text-green-500", iconBg: "bg-green-50", href: "/slug-generator" },
  { id: 'string-obfuscator', category: 'utilities', title: "String Obfuscator", description: "Hide text with ROT13, Base64, and more.", icon: EyeOff, color: "text-slate-500", iconBg: "bg-slate-50", href: "/string-obfuscator" },
  { id: 'text-to-speech', category: 'utilities', title: "Text to Speech", description: "Convert text into spoken words.", icon: Volume2, color: "text-blue-500", iconBg: "bg-blue-50", href: "/text-to-speech" },
  { id: 'password-generator', category: 'utilities', title: "Password Generator", description: "Create strong, secure passwords instantly.", icon: KeyRound, color: "text-emerald-500", iconBg: "bg-emerald-50", href: "/password-generator" },
  { id: 'json-formatter', category: 'utilities', title: "JSON Formatter", description: "Validate, prettify, and minify JSON data.", icon: Braces, color: "text-yellow-500", iconBg: "bg-yellow-50", href: "/json-formatter" },
  { id: 'base64-tool', category: 'utilities', title: "Base64 Converter", description: "Encode and decode text to Base64 format.", icon: Binary, color: "text-slate-500", iconBg: "bg-slate-50", href: "/base64-tool" },
  { id: 'hash-generator', category: 'utilities', title: "Hash Generator", description: "Generate MD5, SHA1, SHA256 hashes instantly.", icon: Hash, color: "text-red-500", iconBg: "bg-red-50", href: "/hash-generator" },
  { id: 'token-generator', category: 'utilities', title: "Token Generator", description: "Create UUIDs, API keys, and random tokens.", icon: Fingerprint, color: "text-purple-500", iconBg: "bg-purple-50", href: "/token-generator" },
  { id: 'uuid-generator', category: 'utilities', title: "UUID Generator", description: "Generate bulk Version 4 UUIDs.", icon: Barcode, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/uuid-generator" },
  { id: 'jwt-debugger', category: 'utilities', title: "JWT Debugger", description: "Decode and inspect JSON Web Tokens.", icon: Bug, color: "text-pink-500", iconBg: "bg-pink-50", href: "/jwt-debugger" },
  { id: 'cron-parser', category: 'utilities', title: "Cron Parser", description: "Understand Cron schedule expressions.", icon: CalendarClock, color: "text-orange-500", iconBg: "bg-orange-50", href: "/cron-parser" },
  { id: 'sql-formatter', category: 'utilities', title: "SQL Formatter", description: "Prettify SQL queries for readability.", icon: Database, color: "text-blue-500", iconBg: "bg-blue-50", href: "/sql-formatter" },
  { id: 'json-diff', category: 'utilities', title: "JSON Diff", description: "Compare two JSON objects semantically.", icon: ArrowLeftRight, color: "text-yellow-500", iconBg: "bg-yellow-50", href: "/json-diff" },
  { id: 'html-entity', category: 'utilities', title: "HTML Entity Encoder", description: "Escape and unescape HTML characters.", icon: Code, color: "text-orange-500", iconBg: "bg-orange-50", href: "/html-entity" },
  { id: 'html-minifier', category: 'utilities', title: "HTML Minifier", description: "Compress HTML code by removing whitespace and comments.", icon: Minimize2, color: "text-red-500", iconBg: "bg-red-50", href: "/html-minifier" },
  { id: 'css-minifier', category: 'utilities', title: "CSS Minifier", description: "Compress CSS to reduce file size.", icon: FileCode2, color: "text-blue-500", iconBg: "bg-blue-50", href: "/css-minifier" },
  { id: 'js-minifier', category: 'utilities', title: "JS Minifier", description: "Basic JavaScript compression.", icon: Zap, color: "text-yellow-500", iconBg: "bg-yellow-50", href: "/js-minifier" },
  { id: 'keycode-info', category: 'utilities', title: "Keycode Info", description: "Press any key to see its code and event details.", icon: Command, color: "text-slate-500", iconBg: "bg-slate-50", href: "/keycode-info" },
  { id: 'user-agent-parser', category: 'utilities', title: "User Agent Parser", description: "Identify browser, OS, and device details.", icon: MonitorSmartphone, color: "text-cyan-500", iconBg: "bg-cyan-50", href: "/user-agent-parser" },
  { id: 'meta-tag-generator', category: 'utilities', title: "Meta Tag Generator", description: "Create SEO-friendly meta tags for your website.", icon: Tag, color: "text-green-500", iconBg: "bg-green-50", href: "/meta-tag-generator" },
  { id: 'url-parser', category: 'utilities', title: "URL Parser", description: "Break down URLs into protocol, host, path, and queries.", icon: Link, color: "text-blue-500", iconBg: "bg-blue-50", href: "/url-parser" },
  { id: 'url-encoder', category: 'utilities', title: "URL Encoder", description: "Encode and decode URLs safely.", icon: Percent, color: "text-purple-500", iconBg: "bg-purple-50", href: "/url-encoder" },

  // ── Utilities: network & device ──
  { id: 'subnet-calculator', category: 'utilities', title: "Subnet Calculator", description: "Calculate CIDR, subnet masks, and IP ranges.", icon: Network, color: "text-cyan-500", iconBg: "bg-cyan-50", href: "/subnet-calculator" },
  { id: 'ip-validator', category: 'utilities', title: "IP Validator", description: "Check if an IP address is valid IPv4 or IPv6.", icon: Globe, color: "text-green-500", iconBg: "bg-green-50", href: "/ip-validator" },
  { id: 'dns-lookup', category: 'utilities', title: "DNS Lookup", description: "Query DNS records via Google DoH.", icon: Radar, color: "text-blue-500", iconBg: "bg-blue-50", href: "/dns-lookup" },
  { id: 'latency-tester', category: 'utilities', title: "Latency Tester", description: "Measure HTTP latency to global servers.", icon: Gauge, color: "text-red-500", iconBg: "bg-red-50", href: "/latency-tester" },
  { id: 'device-info', category: 'utilities', title: "Device Information", description: "Detailed specs about your screen and hardware.", icon: Cpu, color: "text-slate-500", iconBg: "bg-slate-50", href: "/device-info" },
  { id: 'network-info', category: 'utilities', title: "Network Info", description: "View connection type and speed estimate.", icon: Wifi, color: "text-cyan-500", iconBg: "bg-cyan-50", href: "/network-info" },
  { id: 'battery-status', category: 'utilities', title: "Battery Status", description: "Monitor battery level and charging state.", icon: BatteryCharging, color: "text-green-500", iconBg: "bg-green-50", href: "/battery-status" },

  // ── Utilities: math, money & time ──
  { id: 'calculator', category: 'utilities', title: "Scientific Calculator", description: "Perform complex mathematical calculations.", icon: Calculator, color: "text-slate-500", iconBg: "bg-slate-50", href: "/calculator" },
  { id: 'unit-converter', category: 'utilities', title: "Unit Converter", description: "Convert length, weight, temperature, and more.", icon: Ruler, color: "text-blue-500", iconBg: "bg-blue-50", href: "/unit-converter" },
  { id: 'base-converter', category: 'utilities', title: "Base Converter", description: "Convert between binary, octal, decimal, and hexadecimal.", icon: Sigma, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/base-converter" },
  { id: 'number-generator', category: 'utilities', title: "Number Generator", description: "Generate random numbers or sequences.", icon: Dices, color: "text-purple-500", iconBg: "bg-purple-50", href: "/number-generator" },
  { id: 'statistics-tool', category: 'utilities', title: "Statistics Calculator", description: "Compute mean, median, mode, and more.", icon: TrendingUp, color: "text-cyan-500", iconBg: "bg-cyan-50", href: "/statistics-tool" },
  { id: 'prime-factor', category: 'utilities', title: "Prime Factorization", description: "Break numbers down into primes.", icon: Hash, color: "text-red-500", iconBg: "bg-red-50", href: "/prime-factor" },
  { id: 'loan-calculator', category: 'utilities', title: "Loan Calculator", description: "Calculate mortgage or auto loan payments.", icon: Landmark, color: "text-green-500", iconBg: "bg-green-50", href: "/loan-calculator" },
  { id: 'interest-calculator', category: 'utilities', title: "Interest Calculator", description: "Compute simple or compound interest growth.", icon: PiggyBank, color: "text-emerald-500", iconBg: "bg-emerald-50", href: "/interest-calculator" },
  { id: 'salary-calculator', category: 'utilities', title: "Salary Calculator", description: "Convert between hourly, monthly, and annual income.", icon: Wallet, color: "text-yellow-500", iconBg: "bg-yellow-50", href: "/salary-calculator" },
  { id: 'discount-calculator', category: 'utilities', title: "Discount Calculator", description: "Calculate sale price and savings.", icon: BadgePercent, color: "text-red-500", iconBg: "bg-red-50", href: "/discount-calculator" },
  { id: 'date-diff', category: 'utilities', title: "Date Difference", description: "Calculate duration between two dates.", icon: CalendarDays, color: "text-blue-500", iconBg: "bg-blue-50", href: "/date-diff" },
  { id: 'stopwatch', category: 'utilities', title: "Stopwatch", description: "Track time with millisecond precision and laps.", icon: Timer, color: "text-slate-500", iconBg: "bg-slate-50", href: "/stopwatch" },
  { id: 'countdown-timer', category: 'utilities', title: "Countdown Timer", description: "Focus on your tasks with a custom timer.", icon: Hourglass, color: "text-orange-500", iconBg: "bg-orange-50", href: "/countdown-timer" },
  { id: 'world-clock', category: 'utilities', title: "World Clock", description: "Track time across the globe.", icon: Globe, color: "text-blue-500", iconBg: "bg-blue-50", href: "/world-clock" },
  { id: 'timezone-converter', category: 'utilities', title: "Timezone Converter", description: "Compare time differences between cities.", icon: Compass, color: "text-indigo-500", iconBg: "bg-indigo-50", href: "/timezone-converter" },
  { id: 'unix-timestamp', category: 'utilities', title: "Unix Timestamp Converter", description: "Convert epoch time to human dates.", icon: History, color: "text-gray-500", iconBg: "bg-gray-50", href: "/unix-timestamp" },
  { id: 'metronome', category: 'utilities', title: "Metronome", description: "Precise BPM beat generator for music.", icon: Music, color: "text-pink-500", iconBg: "bg-pink-50", href: "/metronome" },
  { id: 'reaction-tester', category: 'utilities', title: "Reaction Time Tester", description: "Test your visual reflexes. Click when it turns green.", icon: MousePointerClick, color: "text-green-500", iconBg: "bg-green-50", href: "/reaction-tester" },
  { id: 'typing-test', category: 'utilities', title: "Typing Speed Test", description: "Check your typing speed (WPM).", icon: Keyboard, color: "text-blue-500", iconBg: "bg-blue-50", href: "/typing-test" },
  { id: 'decision-maker', category: 'utilities', title: "Decision Maker", description: "Coin flip and random picker wheel.", icon: Shuffle, color: "text-purple-500", iconBg: "bg-purple-50", href: "/decision-maker" },
]
