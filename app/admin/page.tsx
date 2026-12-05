import type { Metadata } from "next";
import {
  isAdminAuthenticated,
  isAdminConfigured,
  isUsingDefaultDevPassword,
} from "@/lib/auth/admin";
import {
  isSupabaseConfigured,
  listProfiles,
  listReactions,
  StorageConfigError,
} from "@/lib/db/profiles";
import type { BirthdayProfile, Reaction } from "@/lib/schema/profile";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Creator Dashboard // The Birthday Experience",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return (
      <AdminLoginForm
        usingDefaultDevPassword={isUsingDefaultDevPassword()}
        authConfigured={isAdminConfigured()}
      />
    );
  }

  let profiles: BirthdayProfile[] = [];
  let reactions: Reaction[] = [];
  let storageError: string | null = null;

  try {
    [profiles, reactions] = await Promise.all([
      listProfiles(),
      listReactions(),
    ]);
  } catch (err) {
    storageError =
      err instanceof StorageConfigError
        ? err.message
        : "Unable to load profiles from storage.";
  }

  if (storageError) {
    return (
      <div className="bg-dossier-grid min-h-[100dvh] flex items-center justify-center px-4 text-zinc-100">
        <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#111520] p-8 text-center space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-rose-400">
            STORAGE CONFIGURATION REQUIRED
          </p>
          <h1 className="font-display text-xl font-bold text-white">
            Database Not Ready
          </h1>
          <p className="text-sm text-zinc-300">{storageError}</p>
        </div>
      </div>
    );
  }

  return (
    <AdminDashboardClient
      initialProfiles={profiles}
      initialReactions={reactions}
      supabaseConnected={isSupabaseConfigured()}
    />
  );
}
