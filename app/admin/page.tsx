import type { Metadata } from "next";
import {
  isAdminAuthenticated,
  isUsingDefaultDevPassword,
} from "@/lib/auth/admin";
import {
  isSupabaseConfigured,
  listProfiles,
  listReactions,
} from "@/lib/db/profiles";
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
      />
    );
  }

  const [profiles, reactions] = await Promise.all([
    listProfiles(),
    listReactions(),
  ]);

  return (
    <AdminDashboardClient
      initialProfiles={profiles}
      initialReactions={reactions}
      supabaseConnected={isSupabaseConfigured()}
    />
  );
}
