'use client'
import React from 'react'
import { Home, FileClock, Search } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'

export default function BottomNav() {
    const router = useRouter()
    const pathname = usePathname()

    const navItems = [
        { id: 'home', icon: Home, label: 'Home', href: '/' },
        { id: 'history', icon: FileClock, label: 'My Docs', href: '/my-documents' },
        {
            id: 'search',
            icon: Search,
            label: 'Search',
            action: () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))
        },
    ]

    return (
        <>
            {/* Safe Area Spacer */}
            <div className="h-20 md:hidden" />

            {/* Bottom Bar */}
            <nav aria-label="Primary" className="fixed bottom-0 left-0 z-50 w-full border-t border-border bg-card pb-safe md:hidden">
                <div className="flex items-center justify-around p-2">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href
                        return (
                            <button
                                key={item.id}
                                type="button"
                                aria-current={isActive ? 'page' : undefined}
                                onClick={item.action ? item.action : () => router.push(item.href || '/')}
                                className={`flex min-h-11 min-w-16 flex-col items-center justify-center rounded-xl px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                            >
                                <item.icon className="mb-0.5 h-5 w-5" />
                                <span className="text-[10px] font-bold">{item.label}</span>
                            </button>
                        )
                    })}
                </div>
            </nav>
        </>
    )
}
