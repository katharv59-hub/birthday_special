"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface AdminLoginFormProps {
  usingDefaultDevPassword: boolean;
  authConfigured: boolean;
}

export function AdminLoginForm({
  usingDefaultDevPassword,
  authConfigured,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || loading || !authConfigured) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Incorrect password. Please try again.");
        setLoading(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  return (
    <div className="bg-dossier-grid min-h-[100dvh] flex items-center justify-center px-4 text-zinc-100">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111520]/95 p-8 shadow-2xl space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-400">
            CREATOR ACCESS
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold text-white">
            Birthday Engine Admin
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Sign in to create, edit, preview, and share personalized birthday
            experiences.
          </p>
        </div>

        {!authConfigured && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 font-mono text-xs text-rose-200 leading-relaxed">
            Admin sign-in is disabled until server authentication environment
            variables are configured.
          </div>
        )}

        {authConfigured && usingDefaultDevPassword && (
          <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3.5 font-mono text-xs text-amber-200 leading-relaxed">
            Dev mode: <code>ADMIN_PASSWORD</code> is not set in{" "}
            <code>.env.local</code>, so the temporary password is{" "}
            <strong>birthday-admin</strong>. Set <code>ADMIN_PASSWORD</code>{" "}
            before deploying to Vercel.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono text-xs uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Admin Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password..."
              disabled={!authConfigured}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none disabled:opacity-50"
              autoFocus
            />
          </div>

          {error && (
            <p className="font-mono text-xs text-rose-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || !authConfigured}
            className="w-full min-h-[48px] rounded-xl bg-amber-400 px-6 py-3 font-display font-bold text-zinc-950 hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
          >
            {loading ? "Signing in..." : "Unlock Dashboard"}
          </button>
        </form>
      </div>
    </div>
  );
}
