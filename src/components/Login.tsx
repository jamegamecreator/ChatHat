"use client";

import { useState } from "react";
import { HatLogo } from "@/components/Logo";
import { api, setToken } from "@/lib/client/api";
import type { PublicUser } from "@/lib/client/types";

export default function Login({
  onDone,
}: {
  onDone: (data: { user: PublicUser; isOwner: boolean; created: boolean }) => void;
}) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ token: string; user: PublicUser; isOwner: boolean; created: boolean }>(
        "/api/auth/login",
        { method: "POST", json: { name, password } },
      );
      setToken(res.token);
      onDone({ user: res.user, isOwner: res.isOwner, created: res.created });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center px-5 py-10">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 40% at 50% 0%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 70%)",
        }}
      />
      <form
        onSubmit={submit}
        className="glass-strong animate-pop relative w-full max-w-sm rounded-[32px] p-7 shadow-[0_30px_80px_-25px_rgba(0,0,0,.45)]"
      >
        <div className="flex flex-col items-center text-center">
          <div className="glow-ring rounded-[24px] p-2" style={{ background: "var(--field)" }}>
            <HatLogo size={54} />
          </div>
          <h1 className="mt-4 text-[28px] font-bold tracking-tight">ChatHat</h1>
          <p className="mt-1 text-[13.5px] leading-snug" style={{ color: "var(--muted)" }}>
            Pick a name and a password. New names sign up instantly — existing ones just sign in.
          </p>
        </div>

        <div className="mt-6 space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            autoCapitalize="words"
            autoComplete="username"
            className="field w-full rounded-[18px] px-4 py-3.5 text-[16px] outline-none transition focus:scale-[1.01] focus:shadow-[0_0_0_4px_var(--glow)]"
          />
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            type="password"
            autoComplete="current-password"
            className="field w-full rounded-[18px] px-4 py-3.5 text-[16px] outline-none transition focus:scale-[1.01] focus:shadow-[0_0_0_4px_var(--glow)]"
          />
        </div>

        {error ? (
          <div className="mt-3 rounded-[16px] border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-[13px] font-medium text-red-500">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={busy || name.trim().length < 2 || password.length < 4}
          className="press spring mt-5 w-full rounded-full py-3.5 text-[16px] font-semibold text-white disabled:opacity-40"
          style={{ background: "var(--accent)", boxShadow: "0 12px 30px -12px var(--glow)" }}
        >
          {busy ? "Connecting…" : "Continue"}
        </button>

        <p className="mt-4 text-center text-[11.5px]" style={{ color: "var(--muted)" }}>
          Sessions persist on this device.
        </p>
      </form>
    </div>
  );
}
