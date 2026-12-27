import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { getRelatedTools, getToolById } from '@/lib/seo'
import { getToolFormats, getToolMaxFileSize, getToolProcessing } from '@/config/toolMetadata'

const PROCESSING_LABELS = {
  local: 'In your browser',
  mixed: 'Local, cloud opt-in',
  server: 'Own Gemini API key',
}

export default function ToolInfoSection({ toolId }) {
  const tool = getToolById(toolId)
  if (!tool) return null

  const relatedTools = getRelatedTools(toolId)
  const facts = [
    { label: 'Processing', value: PROCESSING_LABELS[getToolProcessing(tool)] || PROCESSING_LABELS.local },
    { label: 'Formats', value: getToolFormats(tool) },
    { label: 'File limit', value: getToolMaxFileSize(tool) },
  ]

  return (
    <section className="mx-auto mt-6 max-w-6xl px-4 pb-16">
      <div className="grid gap-10 border-t border-border pt-8 lg:grid-cols-[1.15fr_.85fr]">
        <div>
          <p className="boundary-label">About this tool</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-foreground md:text-3xl">{tool.title}</h2>
          <p className="mt-3 max-w-xl font-serif text-base leading-7 text-muted-foreground">{tool.description}</p>
          <dl className="mt-7 grid gap-4 sm:grid-cols-3">
            {facts.map(fact => (
              <div key={fact.label}>
                <dt className="boundary-label">{fact.label}</dt>
                <dd className="mt-1.5 text-sm font-medium text-foreground">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {relatedTools.length > 0 && (
          <div>
            <p className="boundary-label">Related tools</p>
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {relatedTools.map(related => (
                <li key={related.id}>
                  <Link
                    href={related.href || `/${related.id}`}
                    className="group flex items-start justify-between gap-4 py-3 focus-visible:outline-none"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                        {related.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{related.description}</span>
                    </span>
                    <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
