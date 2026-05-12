'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Nav } from '@/components/Nav';
import { useTranslation } from '@/lib/language-context';
import { issueCredential, selectivePresent, fromBase64, type VerifiableCredential } from '@/lib/crypto';

export default function CredentialsPage() {
  const { t } = useTranslation();
  const c = t.credentials;
  const [did, setDid] = useState('');
  const [secretKeyB64, setSecretKeyB64] = useState('');
  const [credentials, setCredentials] = useState<VerifiableCredential[]>([]);
  const [activeTab, setActiveTab] = useState<'mine' | 'issue' | 'present'>('mine');
  const [claims, setClaims] = useState([{ key: '', value: '' }]);
  const [issuing, setIssuing] = useState(false);
  const [issued, setIssued] = useState<VerifiableCredential | null>(null);
  const [selectedCred, setSelectedCred] = useState<VerifiableCredential | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [presentation, setPresentation] = useState('');

  useEffect(() => {
    setDid(localStorage.getItem('freid_did') || '');
    setSecretKeyB64(localStorage.getItem('freid_sk_b64') || '');
    const stored = localStorage.getItem('freid_credentials');
    if (stored) setCredentials(JSON.parse(stored));
  }, []);

  function saveCreds(creds: VerifiableCredential[]) {
    setCredentials(creds);
    localStorage.setItem('freid_credentials', JSON.stringify(creds));
  }

  async function handleIssue() {
    if (!secretKeyB64 || !did) return;
    setIssuing(true);
    try {
      const cred = await issueCredential(did, fromBase64(secretKeyB64), did,
        claims.filter(c => c.key && c.value).map(c => ({ key: c.key, value: c.value })));
      saveCreds([...credentials, cred]);
      setIssued(cred);
    } finally { setIssuing(false); }
  }

  function buildPresentation() {
    if (!selectedCred) return;
    const result = selectivePresent(selectedCred, selectedKeys);
    setPresentation(JSON.stringify(result, null, 2));
  }

  return (
    <div className="min-h-screen bg-[#05050f] text-white flex flex-col">
      <Nav showCredentials />
      <main className="max-w-2xl mx-auto px-4 py-12 w-full">
        <h1 className="text-2xl font-bold mb-6">{c.title}</h1>

        {!did && (
          <div className="bg-amber-600/10 border border-amber-600/30 rounded-xl p-4 mb-6">
            <p className="text-amber-400 text-sm">
              {c.noIdentity}{' '}
              <Link href="/register" className="underline">{c.registerLink}</Link>{' '}
              {c.or}{' '}
              <Link href="/recover" className="underline">{c.recoverLink}</Link>.
            </p>
          </div>
        )}

        <div className="flex gap-2 mb-6">
          {(['mine', 'issue', 'present'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab ? 'bg-blue-600 text-white' : 'bg-zinc-900 text-zinc-400 hover:text-white'}`}>
              {tab === 'mine' ? c.tabMine : tab === 'issue' ? c.tabIssue : c.tabPresent}
            </button>
          ))}
        </div>

        {activeTab === 'mine' && (
          credentials.length === 0
            ? <div className="text-center py-12 text-zinc-500"><p className="text-3xl mb-3">📋</p><p>{c.noCredentials}</p></div>
            : <div className="space-y-3">
                {credentials.map((cred, i) => (
                  <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                    <div className="flex justify-between items-start mb-2">
                      <p className="text-sm font-medium">{c.credential} {i + 1}</p>
                      <span className="text-xs text-zinc-500">{new Date(cred.issuedAt).toLocaleDateString()}</span>
                    </div>
                    {cred.disclosures.map((d, j) => (
                      <div key={j} className="flex gap-2 text-xs"><span className="text-zinc-400 font-mono">{d.key}:</span><span className="text-zinc-300">{String(d.value)}</span></div>
                    ))}
                    <button onClick={() => { setSelectedCred(cred); setSelectedKeys([]); setActiveTab('present'); }}
                      className="mt-3 text-xs text-blue-400 hover:text-blue-300 transition-colors">{c.presentSelectively}</button>
                  </div>
                ))}
              </div>
        )}

        {activeTab === 'issue' && (
          <div>
            <p className="text-zinc-400 text-sm mb-4">{c.issueSub}</p>
            <div className="space-y-3 mb-4">
              {claims.map((claim, i) => (
                <div key={i} className="flex gap-2">
                  <input value={claim.key} onChange={e => setClaims(prev => prev.map((c, j) => j === i ? { ...c, key: e.target.value } : c))}
                    placeholder={c.keyPlaceholder}
                    className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500 text-sm" />
                  <input value={claim.value} onChange={e => setClaims(prev => prev.map((cv, j) => j === i ? { ...cv, value: e.target.value } : cv))}
                    placeholder={c.valuePlaceholder}
                    className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500 text-sm" />
                  {claims.length > 1 && <button onClick={() => setClaims(prev => prev.filter((_, j) => j !== i))} className="text-zinc-500 hover:text-red-400 px-2">✕</button>}
                </div>
              ))}
            </div>
            <button onClick={() => setClaims(prev => [...prev, { key: '', value: '' }])} className="text-sm text-blue-400 hover:text-blue-300 mb-6 block">{c.addClaim}</button>
            <button onClick={handleIssue} disabled={issuing || !did} className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white py-3 rounded-xl font-medium transition-colors">
              {issuing ? c.issuingBtn : c.issueBtn}
            </button>
            {issued && (
              <div className="mt-4 bg-green-600/10 border border-green-600/30 rounded-xl p-4">
                <p className="text-green-400 text-sm font-medium mb-1">{c.issuedSuccess}</p>
                <p className="text-zinc-400 text-xs">{issued.disclosures.length} {c.issuedSub}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'present' && (
          <div>
            <p className="text-zinc-400 text-sm mb-4">{c.presentSub}</p>
            {!selectedCred
              ? <div className="space-y-2">
                  {credentials.map((cred, i) => (
                    <button key={i} onClick={() => { setSelectedCred(cred); setSelectedKeys([]); setPresentation(''); }}
                      className="w-full text-left bg-zinc-900 border border-zinc-800 hover:border-zinc-600 rounded-xl p-4 transition-colors">
                      <p className="text-sm font-medium mb-1">{c.credential} {i + 1}</p>
                      <p className="text-xs text-zinc-400">{cred.disclosures.map(d => d.key).join(', ')}</p>
                    </button>
                  ))}
                </div>
              : <>
                  <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-4 mb-4">
                    <p className="text-sm font-medium mb-3">{c.selectFields}</p>
                    {selectedCred.disclosures.map((d, i) => (
                      <label key={i} className="flex items-center gap-3 cursor-pointer mb-2">
                        <input type="checkbox" checked={selectedKeys.includes(d.key)} onChange={e => setSelectedKeys(prev => e.target.checked ? [...prev, d.key] : prev.filter(k => k !== d.key))} className="accent-blue-500 w-4 h-4" />
                        <span className="text-sm font-mono text-zinc-300">{d.key}</span>
                        <span className="text-sm text-zinc-500">= {String(d.value)}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-2 mb-4">
                    <button onClick={buildPresentation} disabled={selectedKeys.length === 0} className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white py-2 rounded-xl text-sm font-medium transition-colors">{c.generateBtn}</button>
                    <button onClick={() => { setSelectedCred(null); setPresentation(''); }} className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2 rounded-xl text-sm transition-colors">{c.backBtn}</button>
                  </div>
                  {presentation && (
                    <div>
                      <p className="text-xs text-zinc-500 mb-2">{c.presentationNote}</p>
                      <pre className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-xs text-zinc-300 overflow-x-auto max-h-64 overflow-y-auto">{presentation}</pre>
                      <button onClick={() => navigator.clipboard.writeText(presentation)} className="mt-2 text-xs text-blue-400 hover:text-blue-300">{c.copyPresentation}</button>
                    </div>
                  )}
                </>
            }
          </div>
        )}
      </main>
    </div>
  );
}
