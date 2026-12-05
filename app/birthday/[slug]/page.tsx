import Link from "next/link";
import type { Metadata } from "next";
import { getProfileBySlug } from "@/lib/db/profiles";
import {
  sanitizeProfileForPublic,
  type BirthdayProfile,
} from "@/lib/schema/profile";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { safeTokenMatch } from "@/lib/security/tokens";
import { ExperiencePlayer } from "@/components/ExperiencePlayer";

export const dynamic = "force-dynamic";

interface BirthdayPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string; preview?: string }>;
}

export async function generateMetadata({
  params,
}: BirthdayPageProps): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Case File // ${slug.toUpperCase()}`,
    robots: { index: false, follow: false },
  };
}

export default async function BirthdayPage({
  params,
  searchParams,
}: BirthdayPageProps) {
  const { slug } = await params;
  const { t, preview } = await searchParams;

  let profile: BirthdayProfile | null = null;
  let isAdmin = false;
  let storageUnavailable = false;

  try {
    [profile, isAdmin] = await Promise.all([
      getProfileBySlug(slug),
      isAdminAuthenticated(),
    ]);
  } catch {
    storageUnavailable = true;
  }

  if (storageUnavailable) {
    return (
      <div className="bg-dossier-grid min-h-[100dvh] flex items-center justify-center px-4 text-zinc-100">
        <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-[#111520]/90 p-8 text-center shadow-2xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-400">
            503 // TEMPORARILY UNAVAILABLE
          </p>
          <h1 className="font-display text-2xl font-bold text-white">
            Case file service unavailable
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            This birthday experience is temporarily unavailable while storage is
            being configured. Please try again later.
          </p>
          <Link
            href="/"
            className="inline-block rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 font-mono text-xs text-zinc-200 hover:bg-white/10 transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const isPreviewMode = preview === "1" && isAdmin;

  const tokenValid =
    !profile?.requireToken ||
    isPreviewMode ||
    (typeof t === "string" && safeTokenMatch(t, profile.accessToken));

  const statusValid =
    profile && (profile.status === "ready" || isPreviewMode);

  if (!profile || !statusValid || !tokenValid) {
    return (
      <div className="bg-dossier-grid min-h-[100dvh] flex items-center justify-center px-4 text-zinc-100">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111520]/90 p-8 text-center shadow-2xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-rose-400">
            ERROR 404 // ACCESS DENIED
          </p>
          <h1 className="font-display text-2xl font-bold text-white">
            Case file not found
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            This link may be incomplete, expired, or missing its access token.
            Double-check the exact URL shared with you.
          </p>
          <Link
            href="/"
            className="inline-block rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 font-mono text-xs text-zinc-200 hover:bg-white/10 transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const publicProfile = sanitizeProfileForPublic(profile);
  const urlToken = typeof t === "string" ? t : undefined;
  return (
    <ExperiencePlayer
      profile={publicProfile}
      accessToken={urlToken}
      isPreview={isPreviewMode}
    />
  );
}
