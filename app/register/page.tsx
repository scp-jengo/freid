'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Nav } from '@/components/Nav';
import { useTranslation } from '@/lib/language-context';
import { generateKeyPair, splitKey, encryptShare, toBase64 } from '@/lib/crypto';

type Step = 'form' | 'generating' | 'shares';

interface ShareInfo { index: number; label: string; description: string; icon: string; hex: string; saved: boolean; }

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const r = t.register;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<Step>('form');
  const [did, setDid] = useState('');
  const [anchored, setAnchored] = useState(false);
  const [error, setError] = useState('');
  const [shares, setShares] = useState<ShareInfo[]>([]);
  const [activeShare, setActiveShare] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setStep('generating');
    try {
      const kp = generateKeyPair();
      const shareSet = splitKey(kp.seed);
      const encryptedDeviceShare = await encryptShare(shareSet.shares[0], password);

      const res = await fetch('/api/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, publicKey: toBase64(kp.publicKey) }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); setStep('form'); return; }

      localStorage.setItem('freid_did', data.did);
      localStorage.setItem('freid_name', name);
      localStorage.setItem('freid_pk_b64', toBase64(kp.publicKey));
      localStorage.setItem('freid_sk_b64', toBase64(kp.secretKey));
      localStorage.setItem('freid_device_share', encryptedDeviceShare);

      setDid(data.did); setAnchored(data.anchored);
      const icons = ['💻', '☁️', '🌐', '📄', '👥'];
      setShares(shareSet.shares.map((hex, i) => ({
        index: i, label: r.shareLabels[i], description: r.shareDescriptions[i],
        icon: icons[i], hex: i === 0 ? encryptedDeviceShare : hex, saved: i === 0,
      })));
      setStep('shares');
    } catch (err) { console.error(err); setError('Something went wrong.'); setStep('form'); }
  }

  function markSaved(index: number) {
    setShares(prev => prev.map((s, i) => i === index ? { ...s, saved: true } : s));
    if (index < 4) setActiveShare(index + 1);
  }

  function downloadShare(share: ShareInfo) {
    const content = share.index === 4
      ? `FreID Social Recovery Share\nDID: ${did}\n\n${r.halfA} ${share.hex.slice(0, share.hex.length / 2)}\n\n${r.halfB} ${share.hex.slice(share.hex.length / 2)}`
      : `FreID ${share.label}\nDID: ${did}\n\n${share.hex}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `freid-share-${share.index + 1}.txt`; a.click();
    URL.revokeObjectURL(url); markSaved(share.index);
  }

  const allSaved = shares.every(s => s.saved);

  return (
    <div className="min-h-screen bg-[#05050f] text-white flex flex-col">
      <Nav />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg">

          {step === 'form' && (
            <>
              <h1 className="text-3xl font-bold mb-2">{r.title}</h1>
              <p className="text-zinc-400 text-sm mb-2">{r.subtitle}</p>
              <div className="bg-blue-600/10 border border-blue-600/20 rounded-xl px-4 py-3 mb-6 text-xs text-blue-300">{r.keyNote}</div>
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="block text-sm text-zinc-400 mb-1">{r.labelName}</label>
                  <input type="text" value={name} onChange={e => setName(e.target.value)} required
                    placeholder={r.placeholderName}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-1">{r.labelEmail}</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-1">{r.labelPassword} <span className="text-zinc-600">{r.labelPasswordHint}</span></label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8}
                    placeholder={r.placeholderPassword}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500" />
                </div>
                {error && <p className="text-red-400 text-sm">{error}</p>}
                <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-medium transition-colors mt-2">{r.submit}</button>
              </form>
            </>
          )}

          {step === 'generating' && (
            <div className="text-center py-16">
              <div className="text-5xl mb-6 animate-pulse">⚛️</div>
              <h2 className="text-xl font-semibold mb-2">{r.generating}</h2>
              <p className="text-zinc-400 text-sm">{r.generatingSub}</p>
              <p className="text-zinc-600 text-xs mt-2">{r.generatingNote}</p>
            </div>
          )}

          {step === 'shares' && (
            <>
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="text-2xl font-bold">{r.sharesTitle}</h1>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${anchored ? 'bg-green-600/20 text-green-400 border-green-600/30' : 'bg-amber-600/20 text-amber-400 border-amber-600/30'}`}>
                    {anchored ? r.sharesAnchored : r.sharesPending}
                  </span>
                </div>
                <p className="text-zinc-400 text-sm">{r.sharesSub}</p>
                <code className="text-blue-400 text-xs mt-2 block break-all">{did}</code>
              </div>

              <div className="flex gap-2 mb-4 flex-wrap">
                {shares.map((s, i) => (
                  <button key={i} onClick={() => setActiveShare(i)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${activeShare === i ? 'bg-blue-600 text-white' : 'bg-zinc-900 text-zinc-400 hover:text-white'}`}>
                    {s.saved ? '✓ ' : ''}{s.icon} {s.label}
                  </button>
                ))}
              </div>

              {shares[activeShare] && (
                <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">{shares[activeShare].icon}</span>
                    <div>
                      <p className="font-semibold">{r.shareLabels[activeShare]}</p>
                      <p className="text-zinc-400 text-xs">{shares[activeShare].description}</p>
                    </div>
                  </div>
                  <div className="bg-zinc-950 rounded-xl p-3 my-3 font-mono text-xs text-zinc-400 break-all max-h-24 overflow-y-auto">
                    {activeShare === 4
                      ? <><span className="text-blue-400">{r.halfA}</span> {shares[activeShare].hex.slice(0, shares[activeShare].hex.length / 2)}<br /><span className="text-blue-400">{r.halfB}</span> {shares[activeShare].hex.slice(shares[activeShare].hex.length / 2)}</>
                      : shares[activeShare].hex}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => downloadShare(shares[activeShare])}
                      className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg text-sm font-medium transition-colors">
                      {r.download} {activeShare + 1}
                    </button>
                    <button onClick={() => { navigator.clipboard.writeText(shares[activeShare].hex); markSaved(activeShare); }}
                      className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2 rounded-lg text-sm transition-colors">{r.copy}</button>
                  </div>
                  {activeShare === 0 && <p className="text-xs text-zinc-500 mt-2">{r.deviceShareNote}</p>}
                </div>
              )}

              <div className="mt-4 flex justify-between items-center">
                <div className="flex gap-1">
                  {shares.map((s, i) => <div key={i} className={`w-2 h-2 rounded-full ${s.saved ? 'bg-green-500' : 'bg-zinc-700'}`} />)}
                </div>
                <button onClick={() => router.push(`/identity?did=${encodeURIComponent(did)}`)} disabled={!allSaved}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-6 py-2 rounded-xl text-sm font-medium transition-colors">
                  {allSaved ? r.continueBtn : `${r.saveFirst} (${shares.filter(s => s.saved).length}/5)`}
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
