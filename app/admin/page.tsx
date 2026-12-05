import type { Metadata } from "next";
import {
  isAdminAuthenticated,
  isAdminConfigured,
  isUsingDefaultDevPassword,
} from "@/lib/auth/admin";
import {
  DatabaseQueryError,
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

interface AdminLoadError {
  kind: "config" | "query";
  title: string;
  eyebrow: string;
  message: string;
  code?: string;
}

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
  let loadError: AdminLoadError | null = null;

  try {
    [profiles, reactions] = await Promise.all([
      listProfiles(),
      listReactions(),
    ]);
  } catch (err) {
    if (err instanceof StorageConfigError) {
      loadError = {
        kind: "config",
        eyebrow: "STORAGE CONFIGURATION REQUIRED",
        title: "Database Not Ready",
        message: err.message,
      };
    } else if (err instanceof DatabaseQueryError) {
      const safeCode =
        err.code && /^[A-Za-z0-9_-]{1,24}$/.test(err.code) ? err.code : undefined;
      loadError = {
        kind: "query",
        eyebrow: "DATABASE QUERY FAILED",
        title: "Unable to Connect to Supabase",
        message:
          "Supabase credentials are present, but querying the database failed. Check Vercel Function Logs and verify NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and schema tables.",
        code: safeCode,
      };
    } else {
      loadError = {
        kind: "query",
        eyebrow: "DATABASE CONNECTION ERROR",
        title: "Unable to Load Dashboard Data",
        message:
          "A server error occurred while loading profiles from storage. Check server logs for details.",
      };
    }
  }

  if (loadError) {
    return (
      <div className="bg-dossier-grid min-h-[100dvh] flex items-center justify-center px-4 text-zinc-100">
        <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#111520] p-8 text-center space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-rose-400">
            {loadError.eyebrow}
          </p>
          <h1 className="font-display text-xl font-bold text-white">
            {loadError.title}
          </h1>
          <p className="text-sm text-zinc-300 leading-relaxed">
            {loadError.message}
          </p>
          {loadError.code && (
            <p className="font-mono text-xs text-amber-300">
              Error code: {loadError.code}
            </p>
          )}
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
