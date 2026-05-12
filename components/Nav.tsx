'use client';

import Link from 'next/link';
import { useTranslation } from '@/lib/language-context';

export function Nav({ showCredentials = false }: { showCredentials?: boolean }) {
  const { t, locale, setLocale } = useTranslation();

  return (
    <nav className="flex items-center justify-between px-8 py-6 max-w-6xl mx-auto w-full">
      <Link href="/" className="text-2xl font-bold tracking-tight">
        Fre<span className="text-blue-400">ID</span>
      </Link>
      <div className="flex items-center gap-4 text-sm text-zinc-400">
        {showCredentials && (
          <Link href="/credentials" className="hover:text-white transition-colors">
            {t.nav.credentials}
          </Link>
        )}
        <Link href="/verify" className="hover:text-white transition-colors">{t.nav.verify}</Link>
        <Link href="/about" className="hover:text-white transition-colors">{t.nav.about}</Link>
        <Link href="/register" className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-full transition-colors">
          {t.nav.createIdentity}
        </Link>
        <button
          onClick={() => setLocale(locale === 'nl' ? 'en' : 'nl')}
          className="text-xs border border-zinc-700 hover:border-zinc-500 px-2.5 py-1.5 rounded-lg transition-colors text-zinc-400 hover:text-white font-medium"
        >
          {locale === 'nl' ? 'EN' : 'NL'}
        </button>
      </div>
    </nav>
  );
}
