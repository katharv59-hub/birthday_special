import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { hydrateProfileAudio } from "@/lib/audio/audioStorage";
import { getProfileById } from "@/lib/db/profiles";
import { ProfileForm } from "@/components/admin/ProfileForm";

export const dynamic = "force-dynamic";

interface EditProfilePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProfilePage({ params }: EditProfilePageProps) {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin");
  }

  const { id } = await params;
  const profile = await getProfileById(id);
  if (!profile) {
    notFound();
  }

  return (
    <div className="bg-dossier-grid min-h-[100dvh] overflow-x-hidden text-zinc-100">
      <header className="border-b border-white/10 bg-[#090b10]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400">
              EDIT PROFILE
            </p>
            <h1 className="font-display text-xl font-bold text-white">
              {profile.name} (/{profile.slug})
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/birthday/${profile.slug}?preview=1`}
              target="_blank"
              className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2 font-mono text-xs text-amber-200 hover:bg-amber-400/20"
            >
              Preview →
            </Link>
            <Link
              href="/admin"
              className="rounded-xl border border-white/15 px-3.5 py-2 text-xs text-zinc-300 hover:bg-white/5"
            >
              ← Back
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <ProfileForm mode="edit" initialProfile={await hydrateProfileAudio(profile)} />
      </main>
    </div>
  );
}
