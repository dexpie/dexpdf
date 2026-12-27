import React from 'react'
import { Star } from 'lucide-react'

/**
 * Cute shared processing animation: a bouncing paper mascot (blinking eyes,
 * waving arm, pencil in hand, bow) with an orbiting star trail, twinkling
 * stars, and a soft ground shadow. Pure CSS/SVG (dex-* keyframes in
 * globals.css); respects prefers-reduced-motion via the global media query.
 */
export default function ProcessingAnimation({ label = 'Processing...', progress = null, className = '' }) {
  const pct = progress == null ? null : Math.max(0, Math.min(100, Math.round(progress)))
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center text-center py-6 ${className}`}>
      <div className="relative w-40 h-40 mb-2">
        {/* orbit trails */}
        <div className="dex-orbit-ring absolute inset-0 rounded-full border-2 border-dashed border-primary/35" />
        <div
          className="dex-orbit-ring absolute inset-3 rounded-full border-2 border-dotted border-amber-400/40"
          style={{ animationDuration: '7s', animationDirection: 'reverse' }}
        />

        {/* orbiting star with dot trail (counter-rotated to stay upright) */}
        <div className="dex-orbit-ring absolute inset-0" aria-hidden="true">
          <span className="dex-spin-rev absolute w-6 h-6 text-amber-500" style={{ left: 'calc(50% - 12px)', top: -8 }}>
            <Star className="w-6 h-6 drop-shadow-sm" fill="currentColor" strokeWidth={0} />
          </span>
          <span className="absolute w-2.5 h-2.5 rounded-full bg-amber-500/70" style={{ left: 'calc(50% - 34px)', top: 2 }} />
          <span className="absolute w-2 h-2 rounded-full bg-amber-500/45" style={{ left: 'calc(50% - 52px)', top: 14 }} />
          <span className="absolute w-1.5 h-1.5 rounded-full bg-amber-500/30" style={{ left: 'calc(50% - 64px)', top: 30 }} />
        </div>

        <Star className="dex-sparkle absolute top-3 left-0 w-4 h-4 text-amber-400" fill="currentColor" strokeWidth={0} />
        <Star className="dex-sparkle absolute bottom-8 -left-1 w-3.5 h-3.5 text-green-500" fill="currentColor" strokeWidth={0} style={{ animationDelay: '0.6s' }} />
        <Star className="dex-sparkle absolute bottom-2 right-1 w-4 h-4 text-primary" fill="currentColor" strokeWidth={0} style={{ animationDelay: '1.1s' }} />

        {/* ground shadow (centered by flex so the scale animation cannot drift it) */}
        <div className="absolute inset-x-0 bottom-1 flex justify-center pointer-events-none" aria-hidden="true">
          <div className="dex-mascot-shadow w-16 h-3 rounded-full bg-foreground" />
        </div>

        {/* mascot: little paper character */}
        <svg viewBox="0 0 120 120" className="dex-mascot-bounce absolute inset-0 m-auto w-28 h-28" aria-hidden="true">
          {/* feet (drawn first so the body overlaps their tops) */}
          <ellipse cx="50" cy="95" rx="6.5" ry="3.4" fill="#064e3b" />
          <ellipse cx="70" cy="95" rx="6.5" ry="3.4" fill="#064e3b" />

          {/* body */}
          <rect x="30" y="18" width="60" height="72" rx="16" fill="#ffffff" stroke="#047857" strokeWidth="3.5" />
          {/* soft highlight */}
          <ellipse cx="44" cy="30" rx="10" ry="6" fill="#ffffff" opacity="0.55" transform="rotate(-18 44 30)" />

          {/* waving arm (left) */}
          <g className="dex-arm-wave">
            <path d="M33 56 Q21 52 18 41" fill="none" stroke="#047857" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="18" cy="40" r="5" fill="#047857" stroke="#ffffff" strokeWidth="1.6" />
          </g>

          {/* right arm holding a pencil */}
          <path d="M89 56 Q97 61 95 68" fill="none" stroke="#047857" strokeWidth="5.5" strokeLinecap="round" />
          <g transform="rotate(24 94 64)">
            <rect x="90" y="44" width="8" height="5" rx="1.5" fill="#f9a8d4" stroke="#be185d" strokeWidth="1.4" />
            <rect x="90" y="49" width="8" height="16" fill="#fbbf24" stroke="#b45309" strokeWidth="1.4" />
            <path d="M90 65 L98 65 L94 73 Z" fill="#fde68a" stroke="#b45309" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M92.6 70.4 L95.4 70.4 L94 73 Z" fill="#374151" />
          </g>
          <circle cx="94" cy="68" r="4.6" fill="#047857" stroke="#ffffff" strokeWidth="1.6" />

          {/* face */}
          <g className="dex-mascot-eyes">
            <circle cx="51" cy="50" r="4.2" fill="#064e3b" />
            <circle cx="69" cy="50" r="4.2" fill="#064e3b" />
            <circle cx="52.5" cy="48.4" r="1.3" fill="#ffffff" />
            <circle cx="70.5" cy="48.4" r="1.3" fill="#ffffff" />
          </g>
          <ellipse cx="43" cy="59" rx="6" ry="3.4" fill="#f9a8d4" opacity="0.8" />
          <ellipse cx="77" cy="59" rx="6" ry="3.4" fill="#f9a8d4" opacity="0.8" />
          <path d="M54 59 Q60 66.5 66 59 Q60 62.5 54 59 Z" fill="#064e3b" />
          <path d="M57 62.4 Q60 64.6 63 62.4 Q60 61.2 57 62.4 Z" fill="#f9a8d4" />

          {/* paper lines + star badge */}
          <path d="M42 74 H58" stroke="#6ee7b7" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
          <path d="M42 82 H52" stroke="#6ee7b7" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          <path
            d="M72 68 L73.9 72.3 L78.6 72.6 L75 75.4 L76.3 80 L72 77.6 L67.7 80 L69 75.4 L65.4 72.6 L70.1 72.3 Z"
            fill="#f59e0b" stroke="#b45309" strokeWidth="1.3" strokeLinejoin="round"
          />

          {/* bow on the top-right corner */}
          <g transform="rotate(16 84 20)">
            <ellipse cx="75" cy="20" rx="8" ry="5" fill="#ec4899" stroke="#be185d" strokeWidth="1.6" transform="rotate(-24 75 20)" />
            <ellipse cx="93" cy="20" rx="8" ry="5" fill="#ec4899" stroke="#be185d" strokeWidth="1.6" transform="rotate(24 93 20)" />
            <circle cx="84" cy="20" r="3.6" fill="#be185d" />
          </g>
        </svg>
      </div>

      <div className="flex items-end gap-1.5 mb-3 mt-1" aria-hidden="true">
        <span className="dex-bounce-dot bg-primary" style={{ width: 10, height: 10 }} />
        <span className="dex-bounce-dot bg-green-500" style={{ animationDelay: '0.15s', width: 10, height: 10 }} />
        <span className="dex-bounce-dot bg-amber-500" style={{ animationDelay: '0.3s', width: 10, height: 10 }} />
      </div>

      <p className="font-bold text-foreground leading-snug px-4">{label}</p>

      {pct != null && (
        <div className="mt-4 w-72 max-w-full">
          <div className="h-3.5 rounded-full bg-secondary border border-border overflow-hidden">
            <div
              className="dex-shimmer-fill h-full rounded-full bg-gradient-to-r from-primary via-green-500 to-amber-400 transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs font-bold text-muted-foreground tabular-nums">{pct}%</p>
        </div>
      )}
    </div>
  )
}
