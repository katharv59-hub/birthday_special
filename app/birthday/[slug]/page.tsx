import Link from "next/link";
import type { Metadata } from "next";
import { getProfileBySlug } from "@/lib/db/profiles";
import {
  sanitizeProfileForPublic,
  type BirthdayProfile,
} from "@/lib/schema/profile";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { hydrateProfileAudio } from "@/lib/audio/audioStorage";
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
    title: `A Special Birthday Surprise (${slug}) 💗`,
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
      <div
        className="min-h-[100dvh] flex items-center justify-center px-4 text-stone-800"
        style={{
          backgroundColor: "#fff5f7",
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(251, 207, 232, 0.45), transparent 45%), radial-gradient(circle at 80% 80%, rgba(221, 214, 254, 0.45), transparent 50%)",
        }}
      >
        <div className="w-full max-w-md rounded-3xl border-2 border-rose-200/80 bg-white/90 p-8 text-center shadow-xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-rose-500">
            503 // TEMPORARILY UNAVAILABLE
          </p>
          <h1 className="font-serif text-2xl font-bold text-stone-900">
            Surprise temporarily unavailable
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            This birthday surprise is temporarily unavailable while storage is
            being configured. Please try again later.
          </p>
          <Link
            href="/"
            className="inline-block rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 font-mono text-xs text-rose-700 hover:bg-rose-100 transition-colors"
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
      <div
        className="min-h-[100dvh] flex items-center justify-center px-4 text-stone-800"
        style={{
          backgroundColor: "#fff5f7",
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(251, 207, 232, 0.45), transparent 45%), radial-gradient(circle at 80% 80%, rgba(221, 214, 254, 0.45), transparent 50%)",
        }}
      >
        <div className="w-full max-w-md rounded-3xl border-2 border-rose-200/80 bg-white/90 p-8 text-center shadow-xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-rose-500">
            404 // LINK NOT FOUND
          </p>
          <h1 className="font-serif text-2xl font-bold text-stone-900">
            Birthday surprise not found
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            This link may be incomplete, expired, or missing its invite token.
            Double-check the exact URL shared with you.
          </p>
          <Link
            href="/"
            className="inline-block rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 font-mono text-xs text-rose-700 hover:bg-rose-100 transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const hydratedProfile = await hydrateProfileAudio(profile);
  const publicProfile = sanitizeProfileForPublic(hydratedProfile);
  const urlToken = typeof t === "string" ? t : undefined;
  return (
    <ExperiencePlayer
      profile={publicProfile}
      accessToken={urlToken}
      isPreview={isPreviewMode}
    />
  );
}
