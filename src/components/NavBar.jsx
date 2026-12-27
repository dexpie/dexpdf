'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { Download, FileText, Github, Menu, Search, X } from 'lucide-react'
import { usePWA } from '@/hooks/usePWA'
import ThemeToggle from './ThemeToggle'

export default function NavBar() {
  const { i18n, t } = useTranslation()
  const { isInstallable, promptInstall } = usePWA()
  const [mounted, setMounted] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => setMounted(true), [])

  const isIndonesian = mounted && i18n.language?.startsWith('id')

  const toggleLanguage = () => {
    i18n.changeLanguage(isIndonesian ? 'en' : 'id')
  }

  const openSearch = () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
  }

  const closeMobileMenu = () => setMobileMenuOpen(false)

  const navLinks = [
    { label: mounted ? t('nav.merge', 'Merge') : 'Merge', href: '/merge' },
    { label: mounted ? t('nav.compress', 'Compress') : 'Compress', href: '/compress' },
    { label: mounted ? t('nav.convert', 'Convert') : 'Convert', href: '/pdf2word' },
    { label: mounted ? t('nav.sign', 'Sign') : 'Sign', href: '/signature' },
  ]

  return (
    <nav className="glass-strong fixed left-0 top-0 z-50 h-16 w-full border-x-0 border-t-0 shadow-sm">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 md:px-6">
        <Link href="/" onClick={closeMobileMenu} className="group flex items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="DexPDF — home">
          <img
            src="/assets/logo-dexpdf.svg"
            alt=""
            className="h-9 w-9 rounded-lg transition group-hover:-rotate-3"
            width={36}
            height={36}
          />
          <span>
            <span className="block text-lg font-black leading-none tracking-[-0.04em] text-foreground">DexPDF</span>
            <span className="mt-0.5 hidden text-[9px] font-bold uppercase tracking-[0.15em] text-muted-foreground lg:block">Private PDF workspace</span>
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map(link => (
            <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {link.label}
            </Link>
          ))}

          <div className="mx-2 h-5 w-px bg-border" />

          <button type="button" onClick={openSearch} aria-label="Search tools (Ctrl K)" className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Search className="h-4 w-4" />
            <span className="hidden lg:inline">Search tools</span>
            <kbd className="hidden rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:inline">Ctrl K</kbd>
          </button>

          <Link href="/my-documents" className="rounded-lg p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" title="My Documents" aria-label="My Documents">
            <FileText className="h-4 w-4" />
          </Link>

          <a
            href="https://github.com/dexpie/dexpdf"
            target="_blank"
            rel="noreferrer"
            aria-label="DexPDF on GitHub"
            title="Open source — view on GitHub"
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <Github className="h-4 w-4" />
          </a>

          <ThemeToggle />

          {mounted && (
          <button type="button" onClick={toggleLanguage} aria-label={isIndonesian ? 'Ganti ke Bahasa Inggris' : 'Switch to Indonesian'} title={isIndonesian ? 'Ganti ke Bahasa Inggris' : 'Switch to Indonesian'} className="rounded-lg bg-secondary px-2.5 py-2 text-xs font-bold text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {isIndonesian ? 'EN' : 'ID'}
            </button>
          )}

          {isInstallable && (
            <button type="button" onClick={promptInstall} className="ml-1 flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-sm shadow-primary/25 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <button type="button" onClick={openSearch} aria-label="Search tools (Ctrl K)" className="rounded-lg p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Search className="h-5 w-5" /></button>
          <button type="button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileMenuOpen} aria-controls="mobile-nav" className="rounded-lg p-2 text-foreground transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div id="mobile-nav" className="glass-strong absolute left-0 top-full z-50 flex w-full flex-col gap-1 border-x-0 p-3 shadow-xl md:hidden">
          {navLinks.map(link => (
            <Link key={link.href} href={link.href} onClick={closeMobileMenu} className="w-full rounded-xl p-3 text-left text-sm font-bold text-foreground transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {link.label} PDF
            </Link>
          ))}
          <Link href="/my-documents" onClick={closeMobileMenu} className="w-full rounded-xl p-3 text-left text-sm font-bold text-muted-foreground transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            My documents
          </Link>
          <a
            href="https://github.com/dexpie/dexpdf"
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center gap-2 rounded-xl p-3 text-left text-sm font-bold text-muted-foreground transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Github className="h-4 w-4" />
            GitHub — open source
          </a>
          <div className="mt-1 flex items-center gap-2 border-t border-border pt-3">
            <ThemeToggle />
            {mounted && (
              <button type="button" onClick={toggleLanguage} aria-label={isIndonesian ? 'Ganti ke Bahasa Inggris' : 'Switch to Indonesian'} className="rounded-lg bg-secondary px-3 py-2 text-xs font-bold text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {isIndonesian ? 'EN' : 'ID'}
              </button>
            )}
            {isInstallable && (
              <button type="button" onClick={promptInstall} className="ml-auto flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Download className="h-3.5 w-3.5" />
                Install
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
