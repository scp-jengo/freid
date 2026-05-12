'use client';

import Link from "next/link";
import { Nav } from "@/components/Nav";
import { useTranslation } from "@/lib/language-context";

export default function Home() {
  const { t } = useTranslation();
  const h = t.home;

  return (
    <div className="min-h-screen bg-[#05050f] text-white">
      <Nav />
      <main className="max-w-4xl mx-auto px-8 pt-24 pb-32">
        <div className="mb-4">
          <span className="text-xs font-medium bg-blue-600/20 text-blue-400 border border-blue-600/30 px-3 py-1 rounded-full">
            {h.badge}
          </span>
        </div>

        <h1 className="text-6xl font-bold leading-tight mb-6">
          {h.headline1}<br />
          <span className="text-blue-400">{h.headline2}</span>
        </h1>

        <p className="text-xl text-zinc-400 max-w-2xl mb-4 leading-relaxed">{h.sub}</p>
        <p className="text-zinc-500 mb-12 text-sm">{h.keyNote}</p>

        <div className="flex gap-4 flex-wrap">
          <Link href="/register" className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-full text-lg font-medium transition-colors">
            {h.ctaPrimary}
          </Link>
          <Link href="/verify" className="border border-zinc-700 hover:border-zinc-500 text-zinc-300 px-8 py-4 rounded-full text-lg font-medium transition-colors">
            {h.ctaSecondary}
          </Link>
        </div>

        <div className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: '🔑', title: h.feature1Title, body: h.feature1Body },
            { icon: '🛡️', title: h.feature2Title, body: h.feature2Body },
            { icon: '✅', title: h.feature3Title, body: h.feature3Body },
          ].map((f, i) => (
            <div key={i} className="border border-zinc-800 rounded-2xl p-6">
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 border border-amber-600/30 bg-amber-600/5 rounded-2xl p-8">
          <h2 className="text-xl font-semibold mb-3 text-amber-400">{h.whyNowTitle}</h2>
          <p className="text-zinc-300 leading-relaxed mb-4">
            {h.whyNowBody}
          </p>
          <p className="text-zinc-400 text-sm">{h.whyNowSub}</p>
        </div>

        <div className="mt-20 text-center">
          <p className="text-zinc-500 mb-6">{h.bottomNote}</p>
          <Link href="/register" className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-4 rounded-full text-lg font-medium transition-colors inline-block">
            {h.ctaBottom}
          </Link>
        </div>
      </main>
    </div>
  );
}
