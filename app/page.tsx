import Link from "next/link";

export default function HomePage() {
  return (
    <div className="bg-dossier-grid min-h-[100dvh] flex flex-col items-center justify-center px-4 py-12 text-zinc-100">
      <main className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#111520]/90 p-7 sm:p-10 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-amber-400">
            THE BIRTHDAY EXPERIENCE
          </span>
          <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
            ENGINE READY
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          One reusable birthday engine. Endless personalized surprises.
        </h1>
        <p className="mt-3 text-zinc-300 text-base leading-relaxed">
          Every recipient gets a 2–3 minute interactive investigation tailored to
          their habits, inside jokes, and personality—ending in a plot twist,
          interactive cake, and sincere birthday wishes.
        </p>

        <div className="mt-7 space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-400">
            Try Live Sample Profiles
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/birthday/alex"
              className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 hover:bg-amber-400/15 transition-colors"
            >
              <p className="font-display font-bold text-amber-200">
                /birthday/alex →
              </p>
              <p className="mt-1 text-xs text-zinc-300">
                Rich profile · Roast Level 2 · Brain Cells game
              </p>
            </Link>

            <Link
              href="/birthday/sam"
              className="rounded-xl border border-white/15 bg-white/[0.04] p-4 hover:bg-white/[0.08] transition-colors"
            >
              <p className="font-display font-bold text-white">
                /birthday/sam →
              </p>
              <p className="mt-1 text-xs text-zinc-300">
                Minimal profile · Roast Level 1 · Dodge game
              </p>
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6">
          <Link
            href="/admin"
            className="w-full sm:w-auto text-center rounded-xl bg-amber-400 px-6 py-3 font-display text-sm font-bold text-zinc-950 hover:bg-amber-300 transition-colors"
          >
            Open Creator Dashboard
          </Link>
          <span className="font-mono text-[11px] text-zinc-500">
            Create &amp; share links without touching code
          </span>
        </div>
      </main>
    </div>
  );
}
