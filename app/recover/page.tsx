'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Nav } from '@/components/Nav';
import { useTranslation } from '@/lib/language-context';
import { combineShares, keyPairFromSeed, toBase64, decryptShare } from '@/lib/crypto';

type Step = 'intro' | 'shares' | 'recovered';

export default function RecoverPage() {
  const { t } = useTranslation();
  const rc = t.recover;
  const [step, setStep] = useState<Step>('intro');
  const [shareInputs, setShareInputs] = useState(['', '', '']);
  const [isDeviceShare, setIsDeviceShare] = useState([false, false, false]);
  const [passwords, setPasswords] = useState(['', '', '']);
  const [error, setError] = useState('');
  const [recoveredDid, setRecoveredDid] = useState('');

  async function handleRecover() {
    setError('');
    try {
      const resolved: string[] = [];
      for (let i = 0; i < 3; i++) {
        if (isDeviceShare[i]) {
          if (!passwords[i]) { setError(`Enter password for share ${i + 1}`); return; }
          try { resolved.push(await decryptShare(shareInputs[i], passwords[i])); }
          catch { setError(`Wrong password for share ${i + 1}`); return; }
        } else { resolved.push(shareInputs[i].trim()); }
      }
      const seed = combineShares(resolved);
      const kp = keyPairFromSeed(seed);
      const publicKeyB64 = toBase64(kp.publicKey);
      const res = await fetch(`/api/resolve-by-key?publicKey=${encodeURIComponent(publicKeyB64)}`);
      const data = await res.json();
      if (!res.ok || !data.did) { setError('Could not find an identity matching these shares.'); return; }
      localStorage.setItem('freid_did', data.did);
      localStorage.setItem('freid_name', data.name);
      localStorage.setItem('freid_pk_b64', publicKeyB64);
      localStorage.setItem('freid_sk_b64', toBase64(kp.secretKey));
      setRecoveredDid(data.did);
      setStep('recovered');
    } catch (err) { console.error(err); setError('Recovery failed. Check your shares.'); }
  }

  return (
    <div className="min-h-screen bg-[#05050f] text-white flex flex-col">
      <Nav />
      <main className="flex-1 max-w-xl mx-auto px-4 py-16 w-full">

        {step === 'intro' && (
          <>
            <h1 className="text-3xl font-bold mb-3">{rc.title}</h1>
            <p className="text-zinc-400 mb-6 leading-relaxed">{rc.subtitle}</p>
            <div className="space-y-3 mb-8">
              {rc.shareLabels.map((s, i) => (
                <div key={i} className="flex gap-3 bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                  <div className="w-7 h-7 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-bold text-zinc-400 shrink-0">{i + 1}</div>
                  <div>
                    <p className="text-sm font-medium">{s.label}</p>
                    <p className="text-xs text-zinc-500">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => setStep('shares')} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-medium transition-colors">{rc.startBtn}</button>
          </>
        )}

        {step === 'shares' && (
          <>
            <h1 className="text-3xl font-bold mb-2">{rc.sharesTitle}</h1>
            <p className="text-zinc-400 text-sm mb-6">{rc.sharesSub}</p>
            {[0, 1, 2].map(i => (
              <div key={i} className="mb-5">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm text-zinc-400">{rc.shareLabel} {i + 1}</label>
                  <label className="flex items-center gap-2 text-xs text-zinc-500 cursor-pointer">
                    <input type="checkbox" checked={isDeviceShare[i]} onChange={e => setIsDeviceShare(prev => prev.map((v, j) => j === i ? e.target.checked : v))} className="accent-blue-500" />
                    {rc.isEncrypted}
                  </label>
                </div>
                <textarea value={shareInputs[i]} onChange={e => setShareInputs(prev => prev.map((v, j) => j === i ? e.target.value : v))}
                  placeholder={isDeviceShare[i] ? rc.pasteEncrypted : rc.pasteHex} rows={3}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500 font-mono text-xs resize-none" />
                {isDeviceShare[i] && (
                  <input type="password" value={passwords[i]} onChange={e => setPasswords(prev => prev.map((v, j) => j === i ? e.target.value : v))}
                    placeholder={rc.passwordPlaceholder}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500 mt-2" />
                )}
              </div>
            ))}
            {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
            <button onClick={handleRecover} disabled={shareInputs.some(s => !s.trim())}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white py-3 rounded-xl font-medium transition-colors">{rc.recoverBtn}</button>
          </>
        )}

        {step === 'recovered' && (
          <div className="text-center">
            <div className="text-5xl mb-4">✓</div>
            <h1 className="text-2xl font-bold mb-2 text-green-400">{rc.recoveredTitle}</h1>
            <p className="text-zinc-400 text-sm mb-6">{rc.recoveredSub}</p>
            <code className="block text-blue-400 text-xs break-all mb-8 bg-zinc-900 p-3 rounded-xl">{recoveredDid}</code>
            <p className="text-zinc-500 text-sm mb-6">{rc.redistributeNote}</p>
            <Link href={`/identity?did=${encodeURIComponent(recoveredDid)}`}
              className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-xl font-medium transition-colors inline-block">{rc.goToIdentity}</Link>
          </div>
        )}
      </main>
    </div>
  );
}
