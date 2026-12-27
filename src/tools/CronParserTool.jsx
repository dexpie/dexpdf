import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const FIELD_SPECS = [
    { label: 'minute', min: 0, max: 59, names: null },
    { label: 'hour', min: 0, max: 23, names: null },
    { label: 'day of month', min: 1, max: 31, names: null },
    { label: 'month', min: 1, max: 12, names: MONTHS },
    { label: 'day of week', min: 0, max: 7, names: DAYS },
]

// Parses one cron part (number or JAN/SUN-style name) into a value, or throws.
function parseValue(token, spec) {
    if (/^\d+$/.test(token)) {
        const n = Number(token)
        if (n < spec.min || n > spec.max) {
            throw new Error(`${spec.label} value ${n} is out of range (${spec.min}-${spec.max})`)
        }
        return n
    }
    if (spec.names) {
        const prefix = token.slice(0, 3).toUpperCase()
        const idx = spec.names.findIndex(name => name.slice(0, 3).toUpperCase() === prefix)
        if (idx >= 0 && /^[A-Za-z]{3,}$/.test(token)) {
            return spec.label === 'month' ? idx + 1 : idx
        }
    }
    throw new Error(`"${token}" is not a valid ${spec.label}`)
}

function formatValue(value, spec) {
    if (!spec.names) return String(value)
    if (spec.label === 'month') return MONTHS[value - 1]
    return DAYS[value % 7] // cron allows both 0 and 7 for Sunday
}

// Describes one comma-separated element like "*/5", "1-5", "9", "JAN-JUN/2".
function describeElement(element, spec, unit) {
    const [base, stepToken] = element.split('/')
    let step = null
    if (stepToken !== undefined) {
        if (!/^\d+$/.test(stepToken) || Number(stepToken) === 0) {
            throw new Error(`invalid step in "${element}"`)
        }
        step = Number(stepToken)
    }
    const every = step ? `every ${step} ${unit}${step === 1 ? '' : 's'}` : null

    if (base === '*') {
        return every || `every ${unit}`
    }
    if (base.includes('-')) {
        const [fromToken, toToken] = base.split('-')
        const text = `${formatValue(parseValue(fromToken, spec), spec)} through ${formatValue(parseValue(toToken, spec), spec)}`
        return every ? `${every} from ${text}` : text
    }
    const single = formatValue(parseValue(base, spec), spec)
    return every ? `${every} starting at ${single}` : single
}

function describeField(token, spec, unit) {
    return token.split(',').map(el => describeElement(el, spec, unit)).join(', ')
}

function isPlainNumber(token) {
    return /^\d+$/.test(token)
}

const describeCron = (cron) => {
    const parts = cron.trim().split(/\s+/).filter(Boolean)
    if (parts.length !== 5) {
        return `Invalid cron expression: expected 5 fields (minute hour day-of-month month day-of-week), got ${parts.length}.`
    }

    const [min, hour, dom, month, dow] = parts
    let timeText
    try {
        const minuteText = describeField(min, FIELD_SPECS[0], 'minute')
        const hourText = describeField(hour, FIELD_SPECS[1], 'hour')

        if (min === '*' && hour === '*') {
            timeText = 'Every minute'
        } else if (hour === '*' && min.startsWith('*/')) {
            timeText = `Every ${min.split('/')[1]} minutes`
        } else if (hour === '*') {
            timeText = `At ${minuteText} past every hour`
        } else if (min === '*') {
            timeText = `Every minute during ${hourText}`
        } else if (isPlainNumber(min) && isPlainNumber(hour)) {
            timeText = `At ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`
        } else {
            timeText = `At ${minuteText} during ${hourText}`
        }
    } catch (e) {
        return `Invalid cron expression: ${e.message}.`
    }

    const datePhrases = []
    try {
        if (dom !== '*') datePhrases.push(`on day-of-month ${describeField(dom, FIELD_SPECS[2], 'day')}`)
        if (month !== '*') datePhrases.push(`in ${describeField(month, FIELD_SPECS[3], 'month')}`)
        if (dow !== '*') {
            datePhrases.push(`on ${describeField(dow, FIELD_SPECS[4], 'day')}`)
        }
    } catch (e) {
        return `Invalid cron expression: ${e.message}.`
    }

    let desc = timeText
    if (datePhrases.length > 0) desc += ` ${datePhrases.join(' ')}`
    if (dom !== '*' && dow !== '*') {
        desc += ' (note: when both day-of-month and day-of-week are restricted, cron runs when either matches)'
    }
    return desc
}

export default function CronParserTool() {
    const [expression, setExpression] = useState('*/5 * * * *')
    const [desc, setDesc] = useState(describeCron('*/5 * * * *'))

    const handleInput = (val) => {
        setExpression(val)
        setDesc(describeCron(val))
    }

    const setExample = (val) => {
        setExpression(val)
        setDesc(describeCron(val))
    }

    return (
        <ToolLayout title="Cron Parser" description="Understand Cron schedule expressions.">
            <div className="max-w-4xl mx-auto flex flex-col gap-8">
                {/* Input */}
                <div className="bg-card p-8 rounded-[2rem] shadow-xl border border-border flex flex-col items-center gap-6">
                    <div className="w-full relative">
                        <input
                            type="text"
                            value={expression}
                            onChange={e => handleInput(e.target.value)}
                            className="w-full text-center text-4xl font-mono font-bold text-foreground bg-secondary border-2 border-border rounded-2xl p-6 outline-none focus:border-primary focus:bg-card transition-all"
                        />
                        <div className="absolute -bottom-6 left-0 w-full flex justify-between text-xs font-mono text-muted-foreground px-8">
                            <span>MIN</span>
                            <span>HOUR</span>
                            <span>DOM</span>
                            <span>MON</span>
                            <span>DOW</span>
                        </div>
                    </div>

                    <div className={`text-2xl font-bold text-center mt-4 px-8 py-4 rounded-xl border ${desc.startsWith('Invalid') ? 'text-destructive bg-destructive/10 border-destructive/30' : 'text-primary bg-primary/10 border-primary/20'}`}>
                        "{desc}"
                    </div>
                </div>

                {/* Cheat Sheet */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <ExampleBtn val="* * * * *" label="Every Minute" set={setExample} />
                    <ExampleBtn val="0 0 * * *" label="Midnight Daily" set={setExample} />
                    <ExampleBtn val="0 9 * * 1" label="Mondays at 9AM" set={setExample} />
                    <ExampleBtn val="0 0 1 * *" label="1st of Month" set={setExample} />
                    <ExampleBtn val="*/15 * * * *" label="Every 15 Mins" set={setExample} />
                    <ExampleBtn val="0 12 * * 1-5" label="Weekdays Noon" set={setExample} />
                </div>
            </div>
        </ToolLayout>
    )
}

function ExampleBtn({ val, label, set }) {
    return (
        <button
            onClick={() => set(val)}
            className="p-4 bg-card rounded-xl shadow-sm border border-border hover:shadow-md hover:border-primary/30 transition-all text-left group"
        >
            <div className="font-bold text-foreground text-sm mb-1 group-hover:text-primary">{label}</div>
            <div className="font-mono text-xs text-muted-foreground">{val}</div>
        </button>
    )
}
