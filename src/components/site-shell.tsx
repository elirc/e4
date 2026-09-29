import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

export function SiteShell({
  children,
  sessionLabel,
}: {
  children: React.ReactNode;
  sessionLabel?: string;
}) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.9),_rgba(244,241,234,0.92),_rgba(227,216,194,0.95))] text-stone-900">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8 sm:px-10">
        <header className="flex flex-col gap-6 border-b border-stone-300/70 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Link href="/" className="text-sm font-semibold uppercase tracking-[0.35em] text-stone-500">
              {APP_NAME}
            </Link>
            <p className="max-w-2xl font-serif text-3xl leading-tight text-stone-900 sm:text-4xl">
              Editorial operations, gated publishing, and newsletters in one TypeScript system.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-stone-700">
            <Link href="/admin" className="rounded-full border border-stone-400 px-4 py-2 hover:bg-white/70">
              Admin
            </Link>
            <Link href="/account" className="rounded-full border border-stone-400 px-4 py-2 hover:bg-white/70">
              Account
            </Link>
            <Link href="/login" className="rounded-full bg-stone-900 px-4 py-2 font-medium text-stone-50">
              {sessionLabel ?? "Login"}
            </Link>
          </div>
        </header>
        <main className="flex-1 py-10">{children}</main>
      </div>
    </div>
  );
}
