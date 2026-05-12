'use client';

import Link from 'next/link';
import { Nav } from '@/components/Nav';
import { useTranslation } from '@/lib/language-context';

export default function AboutPage() {
  const { t } = useTranslation();
  const a = t.about;

  return (
    <div className="min-h-screen bg-[#05050f] text-white flex flex-col">
      <Nav />
      <main className="max-w-2xl mx-auto px-8 py-16">
        <h1 className="text-4xl font-bold mb-4">{a.title}</h1>
        <p className="text-zinc-400 mb-12 text-lg leading-relaxed">{a.sub}</p>

        <div className="space-y-12">
          {[
            { title: a.problemTitle, body: a.problemBody },
            { title: a.solutionTitle, body: a.solutionBody },
            { title: a.standardTitle, body: a.standardBody },
            { title: a.openSourceTitle, body: a.openSourceBody },
          ].map((s, i) => (
            <section key={i}>
              <h2 className="text-xl font-semibold mb-3">{s.title}</h2>
              <p className="text-zinc-400 leading-relaxed">{s.body}</p>
            </section>
          ))}

          <section className="border border-zinc-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold mb-2">{a.builtByTitle}</h2>
            <p className="text-zinc-400 text-sm leading-relaxed">{a.builtByBody}</p>
          </section>
        </div>

        <div className="mt-12">
          <Link href="/register" className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-full font-medium transition-colors inline-block">
            {a.ctaBtn}
          </Link>
        </div>
      </main>
    </div>
  );
}
