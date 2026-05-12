import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { shamirSplit, shamirCombine, shareToHex, hexToShare } from './shamir';

// ── Helpers ──────────────────────────────────────────────────────────────────

export function randomBytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

export function toBase64(buf: Uint8Array): string {
  return btoa(String.fromCharCode(...buf));
}

export function fromBase64(s: string): Uint8Array {
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}

export function toHex(buf: Uint8Array): string {
  return Array.from(buf).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

// ── ML-DSA-65 (quantum-safe signing) ─────────────────────────────────────────

export interface KeyPair {
  seed: Uint8Array;       // 32 bytes — this is what we split with Shamir
  publicKey: Uint8Array;
  secretKey: Uint8Array;
}

export function generateKeyPair(): KeyPair {
  const seed = randomBytes(32);
  const { publicKey, secretKey } = ml_dsa65.keygen(seed);
  return { seed, publicKey, secretKey };
}

export function keyPairFromSeed(seed: Uint8Array): KeyPair {
  const { publicKey, secretKey } = ml_dsa65.keygen(seed);
  return { seed, publicKey, secretKey };
}

export function sign(secretKey: Uint8Array, message: Uint8Array): Uint8Array {
  return ml_dsa65.sign(secretKey, message);
}

export function verify(publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array): boolean {
  return ml_dsa65.verify(publicKey, message, signature);
}

// ── Shamir 3-of-5 ────────────────────────────────────────────────────────────

export interface ShareSet {
  shares: string[];   // hex encoded, index 0–4 = shares 1–5
  threshold: number;
  total: number;
}

export function splitKey(seed: Uint8Array): ShareSet {
  const shares = shamirSplit(seed, 5, 3);
  return {
    shares: shares.map(shareToHex),
    threshold: 3,
    total: 5,
  };
}

export function combineShares(hexShares: string[]): Uint8Array {
  if (hexShares.length < 3) throw new Error('Need at least 3 shares');
  return shamirCombine(hexShares.map(hexToShare));
}

// ── AES-256-GCM share encryption (for password-protected device share) ────────

export async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: 210_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptShare(shareHex: string, password: string): Promise<string> {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveKey(password, salt);
  const data = new TextEncoder().encode(shareHex);
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv.buffer as ArrayBuffer }, key, data));
  // Format: salt(16) + iv(12) + ciphertext
  const out = new Uint8Array(salt.length + iv.length + encrypted.length);
  out.set(salt, 0);
  out.set(iv, 16);
  out.set(encrypted, 28);
  return toBase64(out);
}

export async function decryptShare(encryptedB64: string, password: string): Promise<string> {
  const buf = fromBase64(encryptedB64);
  const salt = buf.slice(0, 16);
  const iv = buf.slice(16, 28);
  const ciphertext = buf.slice(28);
  const key = await deriveKey(password, salt);
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv.buffer as ArrayBuffer }, key, ciphertext);
  return new TextDecoder().decode(decrypted);
}

// ── SD-JWT Selective Disclosure ───────────────────────────────────────────────

export interface Claim {
  key: string;
  value: string | number | boolean;
}

export interface Disclosure {
  salt: string;
  key: string;
  value: string | number | boolean;
  hash: string;
}

export async function makeDisclosure(key: string, value: string | number | boolean): Promise<Disclosure> {
  const salt = toBase64(randomBytes(16));
  const input = new TextEncoder().encode(JSON.stringify([salt, key, value]));
  const hashBytes = sha256(input);
  const hash = toBase64(hashBytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  return { salt, key, value, hash };
}

export interface VerifiableCredential {
  id: string;
  issuer: string;           // DID of issuer
  subject: string;          // DID of holder
  issuedAt: number;
  disclosureHashes: string[];
  disclosures: Disclosure[];
  signature: string;        // base64 ML-DSA signature over the credential body
}

export async function issueCredential(
  issuerDid: string,
  issuerSecretKey: Uint8Array,
  subjectDid: string,
  claims: Claim[]
): Promise<VerifiableCredential> {
  const disclosures = await Promise.all(claims.map(c => makeDisclosure(c.key, c.value)));
  const id = toBase64(randomBytes(16));
  const issuedAt = Date.now();

  const body = JSON.stringify({
    id, issuer: issuerDid, subject: subjectDid, issuedAt,
    disclosureHashes: disclosures.map(d => d.hash),
  });

  const sig = sign(issuerSecretKey, new TextEncoder().encode(body));

  return {
    id, issuer: issuerDid, subject: subjectDid, issuedAt,
    disclosureHashes: disclosures.map(d => d.hash),
    disclosures,
    signature: toBase64(sig),
  };
}

export function selectivePresent(credential: VerifiableCredential, keys: string[]): {
  credential: Omit<VerifiableCredential, 'disclosures'>;
  revealed: Disclosure[];
} {
  return {
    credential: {
      id: credential.id,
      issuer: credential.issuer,
      subject: credential.subject,
      issuedAt: credential.issuedAt,
      disclosureHashes: credential.disclosureHashes,
      signature: credential.signature,
    },
    revealed: credential.disclosures.filter(d => keys.includes(d.key)),
  };
}
