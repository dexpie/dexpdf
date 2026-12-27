// Prime factorization for big integers (BigInt) using deterministic
// Miller-Rabin primality testing (valid below 2^64) and Pollard's Rho.

const SMALL_PRIMES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]

function modPow(base, exponent, modulus) {
  let result = 1n
  let b = base % modulus
  let e = exponent
  while (e > 0n) {
    if (e & 1n) result = (result * b) % modulus
    e >>= 1n
    b = (b * b) % modulus
  }
  return result
}

function gcd(a, b) {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y !== 0n) {
    ;[x, y] = [y, x % y]
  }
  return x
}

export function isPrimeBigInt(n) {
  if (n < 2n) return false
  for (const p of SMALL_PRIMES) {
    if (n === p) return true
    if (n % p === 0n) return false
  }
  // Write n - 1 = d * 2^r with d odd.
  let d = n - 1n
  let r = 0n
  while ((d & 1n) === 0n) {
    d >>= 1n
    r += 1n
  }
  // Deterministic for n < 2^64 with the first 12 prime bases.
  for (const a of SMALL_PRIMES) {
    let x = modPow(a, d, n)
    if (x === 1n || x === n - 1n) continue
    let composite = true
    for (let i = 1n; i < r; i += 1n) {
      x = (x * x) % n
      if (x === n - 1n) {
        composite = false
        break
      }
    }
    if (composite) return false
  }
  return true
}

function pollardRho(n) {
  if (n % 2n === 0n) return 2n
  if (n % 3n === 0n) return 3n
  // Deterministic retries: iteration constants c = 1, 2, 3, ...
  for (let c = 1n; ; c += 1n) {
    let x = (2n + c) % n
    let y = x
    let d = 1n
    const f = (v) => (v * v + c) % n
    let guard = 0n
    while (d === 1n) {
      x = f(x)
      y = f(f(y))
      d = gcd(x > y ? x - y : y - x, n)
      guard += 1n
      if (guard > 1000000n) break
    }
    if (d !== n && d > 1n) return d
  }
}

function factorInto(n, out) {
  if (n === 1n) return
  if (isPrimeBigInt(n)) {
    out.push(n)
    return
  }
  const divisor = pollardRho(n)
  factorInto(divisor, out)
  factorInto(n / divisor, out)
}

// Returns ascending prime factors of n (BigInt), with repetition.
export function primeFactorize(n) {
  if (typeof n !== 'bigint' || n < 1n) throw new Error('Expected a positive BigInt')
  if (n === 1n) return []
  const out = []
  factorInto(n, out)
  return out.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}
