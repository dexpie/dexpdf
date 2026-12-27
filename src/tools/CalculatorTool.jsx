import React, { useState } from 'react'
import ToolLayout from '../components/common/ToolLayout'
import { Delete } from 'lucide-react'

const FUNCTIONS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    log: Math.log10,
    ln: Math.log,
    sqrt: Math.sqrt,
}

// Safe evaluator: tokenizes numbers, operators (+ - * / ^), parentheses,
// constants (π, e) and a small set of math functions. No eval().
function evaluateExpression(input) {
    const tokens = []
    let i = 0
    const source = input.replace(/×/g, '*').replace(/÷/g, '/')
    while (i < source.length) {
        const ch = source[i]
        if (/\s/.test(ch)) { i += 1; continue }
        if (/[0-9.]/.test(ch)) {
            let num = ''
            while (i < source.length && /[0-9.]/.test(source[i])) { num += source[i]; i += 1 }
            const value = Number(num)
            if (!Number.isFinite(value)) throw new Error('Invalid number')
            tokens.push({ type: 'number', value })
            continue
        }
        if (/[A-Za-zπ]/.test(ch)) {
            let name = ''
            while (i < source.length && /[A-Za-zπ]/.test(source[i])) { name += source[i]; i += 1 }
            if (name === 'π' || name === 'pi') tokens.push({ type: 'number', value: Math.PI })
            else if (name === 'e') tokens.push({ type: 'number', value: Math.E })
            else if (Object.prototype.hasOwnProperty.call(FUNCTIONS, name)) tokens.push({ type: 'function', value: name })
            else throw new Error('Unknown token')
            continue
        }
        if ('+-*/^()'.includes(ch)) {
            tokens.push({ type: ch, value: ch })
            i += 1
            continue
        }
        throw new Error('Unknown character')
    }

    let pos = 0
    const peek = () => tokens[pos]
    const consume = (type) => {
        if (peek()?.type === type) { pos += 1; return true }
        return false
    }

    function parseAtom() {
        const token = peek()
        if (!token) throw new Error('Unexpected end')
        if (token.type === 'number') { pos += 1; return token.value }
        if (token.type === 'function') {
            pos += 1
            if (!consume('(')) throw new Error('Expected (')
            const arg = parseExpression()
            if (!consume(')')) throw new Error('Expected )')
            return FUNCTIONS[token.value](arg)
        }
        if (token.type === '(') {
            pos += 1
            const value = parseExpression()
            if (!consume(')')) throw new Error('Expected )')
            return value
        }
        throw new Error('Unexpected token')
    }

    function parseUnary() {
        if (consume('-')) return -parseUnary()
        if (consume('+')) return parseUnary()
        return parseAtom()
    }

    function parsePower() {
        const base = parseUnary()
        if (consume('^') || consume('**')) {
            return Math.pow(base, parsePower())
        }
        return base
    }

    function parseTerm() {
        let value = parsePower()
        while (peek() && (peek().type === '*' || peek().type === '/' || peek().type === 'number' || peek().type === 'function' || peek().type === '(')) {
            const op = tokens[pos].type
            if (op === '*' || op === '/') pos += 1
            const rhs = parsePower()
            value = op === '/' ? value / rhs : value * rhs
        }
        return value
    }

    function parseExpression() {
        let value = parseTerm()
        while (peek()?.type === '+' || peek()?.type === '-') {
            const op = tokens[pos].type
            pos += 1
            const rhs = parseTerm()
            value = op === '+' ? value + rhs : value - rhs
        }
        return value
    }

    const result = parseExpression()
    if (pos !== tokens.length) throw new Error('Trailing tokens')
    return result
}

export default function CalculatorTool() {
    const [display, setDisplay] = useState('0')
    const [equation, setEquation] = useState('')
    const [shouldReset, setShouldReset] = useState(false)

    const handleNumber = (num) => {
        if (display === 'Error' || display === '0' || shouldReset) {
            setDisplay(num === '.' ? '0.' : num)
            setShouldReset(false)
        } else {
            setDisplay(display + num)
        }
    }

    const compute = (expr) => {
        const result = evaluateExpression(expr)
        if (!Number.isFinite(result)) throw new Error('Non-finite result')
        return String(Math.round(result * 100000000) / 100000000)
    }

    const handleOperator = (op) => {
        if (display === 'Error') return
        // Chain operations: fold the pending equation into the display first
        // so 2 + 3 + 4 keeps the running total instead of dropping "2 +".
        if (equation) {
            try {
                const folded = compute(equation + display)
                setDisplay(folded)
                setEquation(`${folded} ${op} `)
            } catch {
                setDisplay('Error')
                setEquation('')
            }
        } else {
            setEquation(`${display} ${op} `)
        }
        setShouldReset(true)
    }

    const backspace = () => {
        if (shouldReset || display === 'Error') {
            setDisplay('0')
            setEquation('')
            setShouldReset(false)
            return
        }
        const next = display.slice(0, -1)
        setDisplay(next === '' || next === '-' ? '0' : next)
    }

    const calculate = () => {
        try {
            const expr = equation ? equation + display : display
            setDisplay(compute(expr))
            setEquation('')
        } catch {
            setDisplay('Error')
            setEquation('')
        }
        setShouldReset(true)
    }

    const clear = () => {
        setDisplay('0')
        setEquation('')
        setShouldReset(false)
    }

    const numberButton = 'p-4 rounded-xl bg-slate-700 text-white font-bold text-xl hover:bg-slate-600 transition-colors shadow-lg'
    const operatorButton = 'p-4 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors'
    const utilityButton = 'p-4 rounded-xl bg-slate-700 text-white font-bold hover:bg-slate-600 transition-colors'
    const functionButton = 'p-4 rounded-xl bg-slate-800 text-muted-foreground font-bold text-sm hover:bg-slate-700 transition-colors'

    return (
        <ToolLayout title="Scientific Calculator" description="Perform complex mathematical calculations.">
            <div className="max-w-md mx-auto">
                <div className="bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-800">
                    {/* Display */}
                    <div className="bg-slate-800 rounded-2xl p-4 mb-6 text-right h-32 flex flex-col justify-end overflow-hidden">
                        <div className="text-muted-foreground text-sm h-6 truncate">{equation}</div>
                        <div className="text-white text-4xl font-mono font-bold tracking-wider truncate">{display}</div>
                    </div>

                    {/* Keypad */}
                    <div className="grid grid-cols-4 gap-3">
                        <button onClick={clear} className="col-span-1 p-4 rounded-xl bg-red-500/20 text-red-400 font-bold hover:bg-red-500/30 transition-colors">AC</button>
                        <button onClick={() => handleNumber('(')} className={utilityButton}>(</button>
                        <button onClick={() => handleNumber(')')} className={utilityButton}>)</button>
                        <button onClick={() => handleOperator('/')} className={operatorButton} aria-label="Divide">÷</button>

                        <button onClick={() => handleNumber('sin(')} className={functionButton}>sin</button>
                        <button onClick={() => handleNumber('cos(')} className={functionButton}>cos</button>
                        <button onClick={() => handleNumber('tan(')} className={functionButton}>tan</button>
                        <button onClick={() => handleOperator('*')} className={operatorButton} aria-label="Multiply">×</button>

                        {[7, 8, 9].map(n => <button key={n} onClick={() => handleNumber(String(n))} className={numberButton}>{n}</button>)}
                        <button onClick={() => handleOperator('-')} className={operatorButton} aria-label="Subtract">-</button>

                        {[4, 5, 6].map(n => <button key={n} onClick={() => handleNumber(String(n))} className={numberButton}>{n}</button>)}
                        <button onClick={() => handleOperator('+')} className={operatorButton} aria-label="Add">+</button>

                        {[1, 2, 3].map(n => <button key={n} onClick={() => handleNumber(String(n))} className={numberButton}>{n}</button>)}
                        <button onClick={calculate} className="p-4 rounded-xl bg-primary text-primary-foreground font-bold text-xl hover:bg-primary/90 transition-colors shadow-xl" aria-label="Equals">=</button>

                        <button onClick={() => handleNumber('0')} className={numberButton}>0</button>
                        <button onClick={() => handleNumber('.')} className={utilityButton}>.</button>
                        <button onClick={() => handleNumber('π')} className={utilityButton} aria-label="Pi">π</button>
                        <button onClick={() => handleOperator('^')} className={operatorButton} aria-label="Power">^</button>

                        <button onClick={backspace} className="col-span-4 p-3 rounded-xl bg-slate-800 text-muted-foreground font-bold hover:bg-slate-700 transition-colors flex items-center justify-center gap-2">
                            <Delete className="w-4 h-4" /> Backspace
                        </button>
                    </div>
                </div>
            </div>
        </ToolLayout>
    )
}
