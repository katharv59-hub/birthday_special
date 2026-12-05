import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { ProfileForm } from "@/components/admin/ProfileForm";

export const dynamic = "force-dynamic";

export default async function NewProfilePage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin");
  }

  return (
    <div className="bg-dossier-grid min-h-[100dvh] overflow-x-hidden text-zinc-100">
      <header className="border-b border-white/10 bg-[#090b10]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400">
              NEW RECIPIENT
            </p>
            <h1 className="font-display text-xl font-bold text-white">
              Create Birthday Profile
            </h1>
          </div>
          <Link
            href="/admin"
            className="rounded-xl border border-white/15 px-3.5 py-2 text-xs text-zinc-300 hover:bg-white/5"
          >
            ← Back
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <ProfileForm mode="create" />
      </main>
    </div>
  );
}
