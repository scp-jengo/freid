// Shamir's Secret Sharing over GF(256)
// Pure implementation, works in browser and Node.js

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGF() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x = x ^ (x << 1) ^ (x & 0x80 ? 0x1b : 0);
    x &= 0xff;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[(GF_LOG[a] + GF_LOG[b]) % 255];
}

function gfDiv(a: number, b: number): number {
  if (b === 0) throw new Error('Division by zero in GF(256)');
  if (a === 0) return 0;
  return GF_EXP[(GF_LOG[a] - GF_LOG[b] + 255) % 255];
}

function gfPow(x: number, power: number): number {
  return GF_EXP[(GF_LOG[x] * power) % 255];
}

function evalPoly(poly: number[], x: number): number {
  let result = 0;
  for (let i = poly.length - 1; i >= 0; i--) {
    result = gfMul(result, x) ^ poly[i];
  }
  return result;
}

function lagrangeInterpolate(x: number, xs: number[], ys: number[]): number {
  let result = 0;
  for (let i = 0; i < xs.length; i++) {
    let num = 1, den = 1;
    for (let j = 0; j < xs.length; j++) {
      if (i === j) continue;
      num = gfMul(num, x ^ xs[j]);
      den = gfMul(den, xs[i] ^ xs[j]);
    }
    result ^= gfMul(gfDiv(num, den), ys[i]);
  }
  return result;
}

export function shamirSplit(secret: Uint8Array, n: number, k: number): Uint8Array[] {
  const shares: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(secret.length + 1));
  for (let i = 0; i < n; i++) shares[i][0] = i + 1; // x coordinate

  for (let byteIdx = 0; byteIdx < secret.length; byteIdx++) {
    const poly = [secret[byteIdx]];
    for (let i = 1; i < k; i++) {
      poly.push(crypto.getRandomValues(new Uint8Array(1))[0]);
    }
    for (let i = 0; i < n; i++) {
      shares[i][byteIdx + 1] = evalPoly(poly, i + 1);
    }
  }
  return shares;
}

export function shamirCombine(shares: Uint8Array[]): Uint8Array {
  const secretLen = shares[0].length - 1;
  const xs = shares.map(s => s[0]);
  const result = new Uint8Array(secretLen);
  for (let byteIdx = 0; byteIdx < secretLen; byteIdx++) {
    const ys = shares.map(s => s[byteIdx + 1]);
    result[byteIdx] = lagrangeInterpolate(0, xs, ys);
  }
  return result;
}

export function shareToHex(share: Uint8Array): string {
  return Array.from(share).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function hexToShare(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}
