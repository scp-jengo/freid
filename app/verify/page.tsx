'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Nav } from '@/components/Nav';
import { useTranslation } from '@/lib/language-context';

interface Identity {
  did: string; name: string; publicKey: string;
  createdAt: number; iotaBlockId: string | null; verified: boolean;
}

export default function VerifyPage() {
  const { t } = useTranslation();
  const v = t.verify;
  const [input, setInput] = useState('');
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const did = new URLSearchParams(window.location.search).get('did');
    if (did) { setInput(did); lookup(did); }
  }, []);

  async function lookup(did: string) {
    setLoading(true); setError(''); setIdentity(null);
    try {
      const res = await fetch(`/api/resolve/${encodeURIComponent(did)}`);
      const data = await res.json();
      if (!res.ok) setError(v.notFound);
      else setIdentity(data);
    } catch { setError(v.notFound); }
    finally { setLoading(false); }
  }

  function handleSubmit(e: React.FormEvent) { e.preventDefault(); if (input.trim()) lookup(input.trim()); }

  return (
    <div className="min-h-screen bg-[#05050f] text-white flex flex-col">
      <Nav />
      <main className="flex-1 max-w-xl mx-auto px-4 py-16 w-full">
        <h1 className="text-3xl font-bold mb-2">{v.title}</h1>
        <p className="text-zinc-400 text-sm mb-8">{v.subtitle}</p>

        <form onSubmit={handleSubmit} className="flex gap-3 mb-8">
          <input type="text" value={input} onChange={e => setInput(e.target.value)}
            placeholder={v.placeholder}
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500 font-mono text-sm" />
          <button type="submit" disabled={loading || !input.trim()}
            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-medium transition-colors">
            {loading ? '...' : v.btn}
          </button>
        </form>

        {error && (
          <div className="bg-red-600/10 border border-red-600/30 rounded-2xl p-6 text-center">
            <p className="text-4xl mb-3">✗</p>
            <p className="text-red-400 font-medium">{v.notVerified}</p>
            <p className="text-zinc-400 text-sm mt-2">{error}</p>
          </div>
        )}

        {identity && (
          <div className="bg-green-600/10 border border-green-600/30 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-4xl">✓</span>
              <div>
                <p className="font-semibold text-green-400">{v.verified}</p>
                <p className="text-zinc-400 text-sm">{v.verifiedSub}</p>
              </div>
            </div>
            <div className="space-y-3">
              <Row label={v.fieldName} value={identity.name} />
              <Row label={v.fieldDid} value={identity.did} mono />
              <Row label={v.fieldRegistered} value={new Date(identity.createdAt).toLocaleDateString()} />
              <Row label={v.fieldPublicKey} value={identity.publicKey.slice(0, 24) + '...'} mono />
              {identity.iotaBlockId && <Row label={v.fieldIota} value={identity.iotaBlockId.slice(0, 20) + '...'} mono />}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-zinc-400 text-sm shrink-0">{label}</span>
      <span className={`text-sm text-right break-all ${mono ? 'text-blue-400 font-mono text-xs' : ''}`}>{value}</span>
    </div>
  );
}
