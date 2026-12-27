import { describe, it, expect } from 'vitest'
import { primeFactorize, isPrimeBigInt } from '../primeFactor'

describe('primeFactorize', () => {
  it('returns no factors for 1', () => {
    expect(primeFactorize(1n)).toEqual([])
  })

  it('factors small composites with repetition', () => {
    expect(primeFactorize(12n)).toEqual([2n, 2n, 3n])
    expect(primeFactorize(360n)).toEqual([2n, 2n, 2n, 3n, 3n, 5n])
  })

  it('returns the number itself for primes', () => {
    expect(primeFactorize(97n)).toEqual([97n])
    expect(primeFactorize(999999999999999989n)).toEqual([999999999999999989n])
  })

  it('factors Carmichael number 561', () => {
    expect(primeFactorize(561n)).toEqual([3n, 11n, 17n])
  })

  it('factors products of two large primes', () => {
    const product = 1000003n * 999983n
    expect(primeFactorize(product)).toEqual([999983n, 1000003n])
  })

  it('product of factors equals the input for large values', () => {
    const n = 123456789101112131415n
    const product = primeFactorize(n).reduce((acc, f) => acc * f, 1n)
    expect(product).toBe(n)
  })

  it('rejects non-positive input', () => {
    expect(() => primeFactorize(0n)).toThrow()
    expect(() => primeFactorize(-5n)).toThrow()
  })
})

describe('isPrimeBigInt', () => {
  it('identifies primes and composites', () => {
    expect(isPrimeBigInt(2n)).toBe(true)
    expect(isPrimeBigInt(561n)).toBe(false)
    expect(isPrimeBigInt(18446744073709551557n)).toBe(true) // largest prime < 2^64
    expect(isPrimeBigInt(1n)).toBe(false)
  })
})
