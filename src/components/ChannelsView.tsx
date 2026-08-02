"use client";

import { useState } from "react";
import { Avatar } from "@/components/Logo";
import { Btn, Card, SectionTitle, Sheet } from "@/components/ui";
import { CheckSquareIcon, EyeOffIcon, HashIcon, LockIcon, PaletteIcon, PlusIcon } from "@/components/icons";
import { api } from "@/lib/client/api";
import { useApp } from "@/lib/client/app-context";

const CHANNEL_THEMES = [
  { id: "none", label: "Clean" },
  { id: "matrix", label: "Matrix rain" },
  { id: "grid", label: "Cyber grid" },
  { id: "stars", label: "Starry night" },
];

export default function ChannelsView() {
  const { channels, refreshChannels, openChannel, me, isOwner, toast } = useApp();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [phantom, setPhantom] = useState(false);
  const [theme, setTheme] = useState("none");
  const [code, setCode] = useState("");
  const [styling, setStyling] = useState<number | null>(null);

  const rooms = channels.filter((c) => c.kind === "channel");
  const mine = rooms.filter((c) => c.joined);
  const discover = rooms.filter((c) => !c.joined);

  return (
    <div className="px-4 pb-[120px] pt-2">
      <div className="flex items-center gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Join with invite code"
          className="field flex-1 rounded-full px-4 py-2.5 text-[14px] uppercase outline-none"
        />
        <Btn
          small
          onClick={async () => {
            if (!code.trim()) return;
            try {
              const res = await api<{ channel: { id: number; name: string } }>("/api/channels", {
                method: "PATCH",
                json: { join: code.trim() },
              });
              setCode("");
              await refreshChannels();
              openChannel(res.channel.id);
              toast(`Joined ${res.channel.name}`, "success");
            } catch (err) {
              toast(err instanceof Error ? err.message : "Could not join", "danger");
            }
          }}
        >
          Join
        </Btn>
      </div>

      <div className="mt-3">
        <Btn full onClick={() => setCreating(true)}>
          <span className="flex items-center justify-center gap-2">
            <PlusIcon size={16} /> Create a channel
          </span>
        </Btn>
      </div>

      <SectionTitle>Your channels</SectionTitle>
      <div className="space-y-2">
        {mine.length === 0 ? (
          <Card>
            <p className="text-[13.5px]" style={{ color: "var(--muted)" }}>
              You have not joined any channels yet.
            </p>
          </Card>
        ) : null}
        {mine.map((c) => (
          <Card key={c.id} className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[16px]" style={{ background: "var(--field)", color: "var(--muted)" }}>
              {c.phantom ? <EyeOffIcon size={19} /> : <HashIcon size={19} />}
            </div>
            <button className="min-w-0 flex-1 text-left" onClick={() => openChannel(c.id)}>
              <div className="flex items-center gap-1.5 truncate text-[15.5px] font-semibold">
                {c.name}
                {c.locked ? (
                  <span title="Frozen" className="inline-flex" style={{ color: "var(--muted)" }}>
                    <LockIcon size={13} />
                  </span>
                ) : null}
                {c.phantom ? (
                  <span className="rounded-full bg-black/70 px-1.5 py-[1px] text-[9.5px] font-bold text-white">PHANTOM</span>
                ) : null}
              </div>
              <div className="text-[12.5px]" style={{ color: "var(--muted)" }}>
                {c.memberCount} member{c.memberCount === 1 ? "" : "s"} · code {c.code}
              </div>
            </button>
            {c.ownerId === me.id || isOwner ? (
              <button onClick={() => setStyling(c.id)} className="press spring rounded-full px-3 py-2 text-[12px] font-semibold"
                style={{ background: "var(--field)" }} aria-label="Change channel background">
                <PaletteIcon size={15} />
              </button>
            ) : null}
            <button
              onClick={async () => {
                await api("/api/channels", { method: "PATCH", json: { leave: c.id } });
                await refreshChannels();
              }}
              className="press spring rounded-full px-3 py-1.5 text-[12px] font-semibold text-red-500"
              style={{ background: "var(--field)" }}
            >
              Leave
            </button>
          </Card>
        ))}
      </div>

      <SectionTitle>Discover</SectionTitle>
      <div className="space-y-2">
        {discover.length === 0 ? (
          <Card>
            <p className="text-[13.5px]" style={{ color: "var(--muted)" }}>
              Nothing new right now — create one!
            </p>
          </Card>
        ) : null}
        {discover.map((c) => (
          <Card key={c.id} className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-[16px]" style={{ background: "var(--field)", color: "var(--muted)" }}>
              <HashIcon size={19} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15.5px] font-semibold">{c.name}</div>
              <div className="flex -space-x-2 pt-1">
                {c.members.slice(0, 5).map((m) => (
                  <Avatar key={m.id} user={{ name: m.name, avatar: m.avatar }} size={20} showAura={false} />
                ))}
              </div>
            </div>
            <Btn
              small
              onClick={async () => {
                await api("/api/channels", { method: "PATCH", json: { join: c.code ?? c.name } });
                await refreshChannels();
                openChannel(c.id);
              }}
            >
              Join
            </Btn>
          </Card>
        ))}
      </div>

      <Sheet open={creating} onClose={() => setCreating(false)} title="New channel">
        <div className="space-y-3 pt-1">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Channel name"
            className="field w-full rounded-[16px] px-4 py-3 text-[15px] outline-none"
          />
          <div>
            <div className="pb-1.5 text-[12px] font-bold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
              Background pattern
            </div>
            <div className="flex flex-wrap gap-2">
              {CHANNEL_THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className="press spring rounded-full px-3.5 py-2 text-[13px] font-semibold"
                  style={{ background: theme === t.id ? "var(--accent)" : "var(--field)", color: theme === t.id ? "#fff" : "var(--text)" }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          {isOwner ? (
            <button
              onClick={() => setPhantom(!phantom)}
              className="press spring flex w-full items-center justify-between rounded-[16px] px-4 py-3"
              style={{ background: "var(--field)", border: "1px solid var(--border)" }}
            >
              <span className="flex items-center gap-2 text-[14.5px] font-semibold">
                <EyeOffIcon size={16} /> Phantom VIP Vault (invisible)
              </span>
              <span style={{ color: phantom ? "var(--accent)" : "var(--muted)" }}>
                <CheckSquareIcon on={phantom} size={20} />
              </span>
            </button>
          ) : null}
          <Btn
            full
            onClick={async () => {
              if (name.trim().length < 2) return;
              try {
                const res = await api<{ channel: { id: number } }>("/api/channels", {
                  method: "POST",
                  json: { name, phantom, theme },
                });
                setCreating(false);
                setName("");
                await refreshChannels();
                openChannel(res.channel.id);
              } catch (err) {
                toast(err instanceof Error ? err.message : "Could not create", "danger");
              }
            }}
          >
            Create channel
          </Btn>
        </div>
      </Sheet>

      <Sheet open={styling !== null} onClose={() => setStyling(null)} title="Channel background">
        <div className="flex flex-wrap gap-2 pt-1">
          {CHANNEL_THEMES.map((t) => (
            <button
              key={t.id}
              onClick={async () => {
                await api("/api/channels", { method: "PATCH", json: { channelId: styling, theme: t.id } });
                setStyling(null);
                await refreshChannels();
                toast("Channel restyled", "success");
              }}
              className="press spring rounded-full px-4 py-2.5 text-[13.5px] font-semibold"
              style={{ background: "var(--field)" }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
