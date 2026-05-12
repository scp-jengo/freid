'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Nav } from '@/components/Nav';
import { useTranslation } from '@/lib/language-context';
import { sign, fromBase64, toBase64 } from '@/lib/crypto';

interface Identity { did: string; name: string; publicKey: string; createdAt: number; iota_anchored: boolean; }

export default function IdentityPage() {
  const { t } = useTranslation();
  const id = t.identity;
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [authState, setAuthState] = useState<'idle' | 'signing' | 'done' | 'failed'>('idle');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const did = new URLSearchParams(window.location.search).get('did') || localStorage.getItem('freid_did');
    if (!did) { setError(id.noIdentity); return; }
    fetch(`/api/resolve/${encodeURIComponent(did)}`).then(r => r.json()).then(data => {
      if (data.error) setError(data.error); else setIdentity(data);
    }).catch(() => setError(id.noIdentity));
  }, []);

  useEffect(() => {
    if (identity && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, `${window.location.origin}/verify?did=${encodeURIComponent(identity.did)}`, {
        width: 200, margin: 2, color: { dark: '#ffffff', light: '#18181b' },
      });
    }
  }, [identity]);

  async function handleProveOwnership() {
    const sk = localStorage.getItem('freid_sk_b64');
    if (!sk || !identity) { setAuthState('failed'); return; }
    setAuthState('signing');
    try {
      const { challenge } = await fetch('/api/challenge', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ did: identity.did }),
      }).then(r => r.json());
      const sig = sign(fromBase64(sk), new TextEncoder().encode(challenge));
      const res = await fetch('/api/auth', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ did: identity.did, challenge, signature: toBase64(sig) }),
      });
      setAuthState(res.ok ? 'done' : 'failed');
    } catch { setAuthState('failed'); }
  }

  return (
    <div className="min-h-screen bg-[#05050f] text-white flex flex-col">
      <Nav showCredentials />
      <main className="flex-1 max-w-2xl mx-auto px-4 py-12 w-full">
        {error && (
          <div className="text-center py-16">
            <p className="text-red-400 mb-4">{error}</p>
            <Link href="/register" className="text-blue-400 hover:text-blue-300">{id.createLink}</Link>
          </div>
        )}

        {identity && (
          <>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-xl font-bold">
                {identity.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-2xl font-bold">{identity.name}</h1>
                <p className="text-zinc-400 text-sm">{id.subtitle}</p>
              </div>
              <div className="ml-auto flex flex-col gap-1 items-end">
                <span className="bg-green-600/20 text-green-400 border border-green-600/30 text-xs px-3 py-1 rounded-full">✓ Verified</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${identity.iota_anchored ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30' : 'bg-zinc-800 text-zinc-500'}`}>
                  {identity.iota_anchored ? id.anchored : id.localDid}
                </span>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-4">
              <p className="text-xs text-zinc-500 mb-2">{id.did}</p>
              <div className="flex items-center gap-3">
                <code className="text-blue-400 text-xs font-mono break-all flex-1">{identity.did}</code>
                <button onClick={() => { navigator.clipboard.writeText(identity.did); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                  className="text-xs text-zinc-400 hover:text-white border border-zinc-700 px-3 py-1 rounded-lg transition-colors shrink-0">
                  {copied ? '✓' : 'Copy'}
                </button>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-4">
              <p className="text-xs text-zinc-500 mb-1">{id.proveTitle}</p>
              <p className="text-zinc-400 text-xs mb-4">{id.proveBody}</p>
              <button onClick={handleProveOwnership} disabled={authState === 'signing'}
                className={`w-full py-2 rounded-xl text-sm font-medium transition-colors ${
                  authState === 'done' ? 'bg-green-600/20 text-green-400 border border-green-600/30' :
                  authState === 'failed' ? 'bg-red-600/20 text-red-400 border border-red-600/30' :
                  'bg-zinc-800 hover:bg-zinc-700 text-white'}`}>
                {authState === 'idle' ? id.proveBtn : authState === 'signing' ? id.proveSigning : authState === 'done' ? id.proveDone : id.proveFailed}
              </button>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-4">
              <p className="text-xs text-zinc-500 mb-4">{id.qrTitle}</p>
              <div className="flex flex-col items-center gap-3">
                <canvas ref={canvasRef} className="rounded-xl" />
                <p className="text-zinc-500 text-xs text-center">{id.qrSub}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link href="/credentials" className="bg-zinc-900 border border-zinc-800 hover:border-zinc-600 rounded-xl p-4 transition-colors">
                <p className="text-sm font-medium mb-1">📋 {id.credentialsCard}</p>
                <p className="text-xs text-zinc-400">{id.credentialsCardSub}</p>
              </Link>
              <Link href="/recover" className="bg-zinc-900 border border-zinc-800 hover:border-zinc-600 rounded-xl p-4 transition-colors">
                <p className="text-sm font-medium mb-1">🔄 {id.recoverCard}</p>
                <p className="text-xs text-zinc-400">{id.recoverCardSub}</p>
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
