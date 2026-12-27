'use client'
import React, { useEffect, useState } from 'react'
import { AI_MODELS, DEFAULT_AI_MODEL, getStoredAiModel, setStoredAiModel } from '../../services/gemini'

export default function AiModelSelect({ label = 'AI Model', className = '' }) {
  const [model, setModel] = useState(DEFAULT_AI_MODEL)

  useEffect(() => {
    setModel(getStoredAiModel())
  }, [])

  const handleChange = (e) => {
    setModel(e.target.value)
    setStoredAiModel(e.target.value)
  }

  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wide">{label}</span>
      <select
        value={model}
        onChange={handleChange}
        aria-label={label}
        className="p-2.5 rounded-xl border border-border bg-secondary font-bold text-sm text-foreground outline-none focus:ring-2 focus:ring-primary"
      >
        {AI_MODELS.map(m => (
          <option key={m.id} value={m.id}>{m.label} — {m.desc}</option>
        ))}
      </select>
    </label>
  )
}
