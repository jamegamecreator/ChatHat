"use client";

import { useRef, useState } from "react";
import { Avatar, UserName } from "@/components/Logo";
import { Btn, SectionTitle, Sheet } from "@/components/ui";
import { StatusDot, StatusIcon, ThemeSwatch } from "@/components/icons";
import { api, cropSquare } from "@/lib/client/api";
import { useApp } from "@/lib/client/app-context";
import { STATUS_AURAS, THEMES, type PublicUser } from "@/lib/client/types";

export default function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me, setMe, theme, setTheme, logout, toast, connected } = useApp();
  const [bio, setBio] = useState(me.bio);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function save(patch: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await api<{ user: PublicUser }>("/api/profile", { method: "PATCH", json: patch });
      setMe(res.user);
      toast("Profile updated", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Update failed", "danger");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Profile & Appearance">
      <div className="pt-1">
        <div className="flex items-center gap-4">
          <button onClick={() => fileRef.current?.click()} className="press spring relative">
            <Avatar user={me} size={72} />
            <span className="absolute -bottom-1 -right-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
              style={{ background: "var(--accent)" }}>
              edit
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                const dataUrl = await cropSquare(f);
                const up = await api<{ url: string }>("/api/media", { method: "POST", json: { dataUrl, name: "avatar.jpg" } });
                await save({ avatar: up.url });
              } catch (err) {
                toast(err instanceof Error ? err.message : "Avatar upload failed", "danger");
              }
            }}
          />
          <div className="min-w-0 flex-1">
            <UserName name={me.name} role={me.role} className="text-[20px] font-bold tracking-tight" />
            <div className="flex items-center gap-1.5 text-[12.5px]" style={{ color: "var(--muted)" }}>
              <StatusDot tone={connected ? "online" : "warn"} />
              {connected ? "Live connection" : "Reconnecting…"}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {me.badges.map((b) => (
                <span key={b} className="rounded-full px-2 py-[2px] text-[10px] font-bold"
                  style={{ background: "linear-gradient(90deg,#fbbf24,#f59e0b)", color: "#3a2600" }}>
                  {b}
                </span>
              ))}
            </div>
          </div>
        </div>

        <SectionTitle>Bio</SectionTitle>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          onBlur={() => bio !== me.bio && save({ bio })}
          rows={2}
          maxLength={240}
          placeholder="Tell the world something…"
          className="field w-full rounded-[18px] px-4 py-3 text-[15px] outline-none"
        />

        <SectionTitle>Ambient status aura</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(STATUS_AURAS).map(([id, s]) => (
            <button
              key={id}
              disabled={busy}
              onClick={() => void save({ status: id })}
              className="press spring flex items-center gap-2.5 rounded-[18px] px-3 py-2.5 text-left"
              style={{
                background: me.status === id ? "color-mix(in srgb, var(--accent) 16%, transparent)" : "var(--field)",
                border: `1px solid ${me.status === id ? "var(--accent)" : "var(--border)"}`,
              }}
            >
              <span
                className="aura inline-block h-4 w-4 rounded-full"
                style={{ background: s.color, ["--aura-color" as string]: s.color }}
              />
              <span className="flex items-center gap-1.5 text-[13.5px] font-semibold">
                <StatusIcon status={id} size={15} /> {s.label}
              </span>
            </button>
          ))}
        </div>

        <SectionTitle>Theme</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className="press spring rounded-[18px] px-3 py-2.5 text-left"
              style={{
                background: theme === t.id ? "color-mix(in srgb, var(--accent) 16%, transparent)" : "var(--field)",
                border: `1px solid ${theme === t.id ? "var(--accent)" : "var(--border)"}`,
              }}
            >
              <div className="flex items-center gap-2 text-[13.5px] font-semibold">
                <ThemeSwatch theme={t.id} size={16} /> {t.label}
              </div>
              <div className="text-[11.5px]" style={{ color: "var(--muted)" }}>
                {t.hint}
              </div>
            </button>
          ))}
        </div>

        <div className="mt-5">
          <Btn full tone="danger" onClick={logout}>
            Sign out
          </Btn>
        </div>
      </div>
    </Sheet>
  );
}
