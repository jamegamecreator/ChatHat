"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, UserName } from "@/components/Logo";
import { Btn, Card, SectionTitle, Sheet } from "@/components/ui";
import {
  BrainIcon,
  ChatBubbleIcon,
  CheckIcon,
  CrownIcon,
  EyeIcon,
  FlipIcon,
  GlobeIcon,
  HashIcon,
  LockIcon,
  RadiationIcon,
  RewindIcon,
  SpiralIcon,
  StatusDot,
  ThemeSwatch,
} from "@/components/icons";
import { api } from "@/lib/client/api";
import { useApp } from "@/lib/client/app-context";
import { THEMES, type PublicUser } from "@/lib/client/types";

type AdminData = {
  users: PublicUser[];
  channels: { id: number; name: string; kind: string; locked: boolean; phantom: boolean }[];
  keywords: string[];
  watching: number[];
  ghost: boolean;
};

/** Coded vector "clown" avatar used by the Forced Avatar Swap power. */
const CLOWN_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="36" r="20" fill="#ffe0c2"/><path d="M12 30a20 20 0 0 1 40 0Z" fill="#ff375f"/><circle cx="12" cy="28" r="8" fill="#ff375f"/><circle cx="52" cy="28" r="8" fill="#ff375f"/><circle cx="32" cy="40" r="5" fill="#ff2d55"/><circle cx="24" cy="32" r="2.6" fill="#1c1c1e"/><circle cx="40" cy="32" r="2.6" fill="#1c1c1e"/><path d="M23 47c5 5 13 5 18 0" stroke="#c1121f" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  );

const POWER_LIST: { id: string; n: number; label: string; desc: string; needsTarget?: boolean; needsChannel?: boolean }[] = [
  { id: "omnicast", n: 1, label: "Omni-Cast", desc: "Full-screen takeover message", needsTarget: true },
  { id: "voice", n: 2, label: "Voice of God", desc: "Hold to broadcast live mic" },
  { id: "mindreader", n: 3, label: "Mind Reader", desc: "See drafts before send", needsTarget: true },
  { id: "glitch", n: 4, label: "Glitch Matrix", desc: "Corrupt their text 60s", needsTarget: true },
  { id: "doppelganger", n: 5, label: "Doppelgänger", desc: "Speak as any user", needsTarget: true, needsChannel: true },
  { id: "chaos", n: 6, label: "UI Chaos", desc: "Flip or spin their screen", needsTarget: true },
  { id: "frost", n: 7, label: "Frost Lock", desc: "Freeze input behind ice", needsTarget: true },
  { id: "slowmo", n: 8, label: "Slow-Mo Curse", desc: "Force a send cooldown", needsTarget: true },
  { id: "nuke", n: 9, label: "The Nuke", desc: "Shake every screen" },
  { id: "echo", n: 10, label: "Echo Chamber", desc: "Duplicate their messages", needsTarget: true },
  { id: "gravity", n: 11, label: "Gravity Drop", desc: "Ragdoll their UI", needsTarget: true },
  { id: "thanos", n: 12, label: "Thanos Snap", desc: "Disintegrate + erase", needsTarget: true },
  { id: "flashbang", n: 13, label: "Flashbang", desc: "White burst + ringing", needsTarget: true },
  { id: "badge", n: 14, label: "Royal Badge", desc: "Bestow a glowing title", needsTarget: true },
  { id: "avatarswap", n: 15, label: "Avatar Swap", desc: "Force a clown avatar", needsTarget: true },
  { id: "keywords", n: 16, label: "Praise Converter", desc: "Keywords become All Hail Jaber" },
  { id: "spotlight", n: 17, label: "Spotlight Blackout", desc: "Blackout w/ cursor light", needsTarget: true },
  { id: "confetti", n: 18, label: "Confetti Storm", desc: "Rain glowing top-hats" },
  { id: "rewind", n: 19, label: "Time Machine", desc: "Rewind channel history", needsChannel: true },
  { id: "vault", n: 20, label: "Phantom Vault", desc: "Create invisible channel" },
  { id: "ghost", n: 21, label: "Ghost Mode", desc: "Vanish from presence" },
  { id: "purge", n: 22, label: "Global Purge", desc: "Wipe a chat instantly", needsChannel: true },
  { id: "spy", n: 23, label: "Silent Spy", desc: "Read any channel unseen", needsChannel: true },
  { id: "lockdown", n: 24, label: "Channel Lockdown", desc: "Only Owner may speak", needsChannel: true },
  { id: "shadowban", n: 25, label: "Shadow Realm", desc: "They talk, nobody hears", needsTarget: true },
  { id: "theme", n: 26, label: "Theme Override", desc: "Force any visual theme", needsTarget: true },
  { id: "summon", n: 27, label: "Mass Summoning", desc: "Teleport users to a room", needsTarget: true, needsChannel: true },
  { id: "puppeteer", n: 28, label: "The Puppeteer", desc: "Rewrite sent messages" },
  { id: "ban", n: 29, label: "Ban Hammer", desc: "Kick or ban instantly", needsTarget: true },
  { id: "privilege", n: 30, label: "Privilege Transfer", desc: "Grant owner powers", needsTarget: true },
];

export default function AdminPanel() {
  const { toast, keylogs, openChannel, refreshChannels, presence } = useApp();
  const [data, setData] = useState<AdminData | null>(null);
  const [target, setTarget] = useState<number | "all">("all");
  const [channelId, setChannelId] = useState<number | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [seconds, setSeconds] = useState(10);
  const [powers, setPowers] = useState<string[]>([]);
  const [voiceOn, setVoiceOn] = useState(false);
  const voiceActive = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await api<AdminData>("/api/admin/users");
      setData(res);
      if (channelId === null && res.channels[0]) setChannelId(res.channels[0].id);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Admin data failed", "danger");
    }
  }, [channelId, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = useCallback(
    async (action: string, extra: Record<string, unknown> = {}) => {
      try {
        const res = await api<{ message?: string }>("/api/admin/action", {
          method: "POST",
          json: { action, targetId: target, channelId, seconds, ...extra },
        });
        toast(res.message ?? "Done", "success");
        void load();
      } catch (err) {
        toast(err instanceof Error ? err.message : "Power failed", "danger");
      }
    },
    [target, channelId, seconds, toast, load],
  );

  // ---- Voice of God (push to talk) ----
  const startVoice = useCallback(async () => {
    if (voiceActive.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceActive.current = true;
      setVoiceOn(true);
      const loop = () => {
        if (!voiceActive.current) {
          stream.getTracks().forEach((t) => t.stop());
          setVoiceOn(false);
          return;
        }
        const rec = new MediaRecorder(stream);
        const chunks: Blob[] = [];
        rec.ondataavailable = (e) => chunks.push(e.data);
        rec.onstop = () => {
          const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
          const reader = new FileReader();
          reader.onload = () => {
            void api("/api/admin/voice", { method: "POST", json: { audio: String(reader.result) } }).catch(() => {});
          };
          reader.readAsDataURL(blob);
          loop();
        };
        rec.start();
        setTimeout(() => {
          if (rec.state !== "inactive") rec.stop();
        }, 1300);
      };
      loop();
    } catch {
      toast("Microphone blocked", "danger");
    }
  }, [toast]);

  const stopVoice = useCallback(() => {
    voiceActive.current = false;
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = document.activeElement;
      const typing = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
      if (typing) return;
      if (e.key.toLowerCase() === "v" && !e.repeat) void startVoice();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "v") stopVoice();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [startVoice, stopVoice]);

  const targetUser = typeof target === "number" ? data?.users.find((u) => u.id === target) : null;

  function trigger(power: (typeof POWER_LIST)[number]) {
    if (power.needsTarget && target === "all" && ["glitch", "doppelganger", "slowmo", "echo", "thanos", "badge", "avatarswap", "shadowban", "ban", "privilege", "mindreader"].includes(power.id)) {
      toast("Pick a specific user for this power.", "danger");
      return;
    }
    switch (power.id) {
      case "omnicast":
      case "nuke":
      case "badge":
      case "keywords":
      case "doppelganger":
      case "privilege":
      case "theme":
      case "chaos":
      case "rewind":
      case "vault":
        setInput("");
        setPowers(targetUser?.powers ?? []);
        setSheet(power.id);
        break;
      case "voice":
        if (voiceOn) stopVoice();
        else void startVoice();
        break;
      case "spy":
        if (channelId) {
          openChannel(channelId);
          toast("Spying silently — you are not in the member list.", "info");
        }
        break;
      case "avatarswap":
        void run("avatarswap", { value: targetUser?.avatar === CLOWN_AVATAR ? null : CLOWN_AVATAR });
        break;
      case "mindreader":
        void run("mindreader", { on: !(data?.watching ?? []).includes(Number(target)) });
        break;
      case "puppeteer":
        toast("Open a chat, tap a message, then choose Puppeteer.", "info");
        break;
      case "ban":
        void run("ban", { value: "ban" });
        break;
      case "vaultless":
        break;
      default:
        void run(power.id);
        break;
    }
  }

  return (
    <div className="px-4 pb-[120px] pt-2">
      <Card className="mb-3">
        <div className="flex items-center gap-3">
          <span style={{ color: "var(--accent)" }}>
            <CrownIcon size={30} />
          </span>
          <div className="flex-1">
            <div className="text-[17px] font-bold tracking-tight">Owner Command Deck</div>
            <div className="text-[12.5px]" style={{ color: "var(--muted)" }}>
              30 god-tier powers · {presence.length} online · hold <b>V</b> for Voice of God
            </div>
          </div>
          {data?.ghost ? (
            <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: "var(--field)", color: "var(--muted)" }}>
              <EyeIcon size={12} /> GHOST
            </span>
          ) : null}
          {voiceOn ? <span className="rounded-full bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white">LIVE MIC</span> : null}
        </div>
      </Card>

      <Card className="mb-3 space-y-3">
        <div>
          <div className="pb-1.5 text-[12px] font-bold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
            Target
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setTarget("all")}
              className="press spring flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold"
              style={{ background: target === "all" ? "var(--accent)" : "var(--field)", color: target === "all" ? "#fff" : "var(--text)" }}
            >
              <GlobeIcon size={14} /> Everyone online
            </button>
            {(data?.users ?? []).map((u) => (
              <button
                key={u.id}
                onClick={() => setTarget(u.id)}
                className="press spring flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-3 text-[13px] font-semibold"
                style={{ background: target === u.id ? "var(--accent)" : "var(--field)", color: target === u.id ? "#fff" : "var(--text)" }}
              >
                <Avatar user={u} size={24} showAura={false} />
                {u.name}
                {u.online ? <StatusDot tone="online" size={6} /> : null}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="pb-1.5 text-[12px] font-bold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
            Channel
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {(data?.channels ?? []).map((c) => (
              <button
                key={c.id}
                onClick={() => setChannelId(c.id)}
                className="press spring flex shrink-0 items-center rounded-full px-3.5 py-2 text-[13px] font-semibold"
                style={{ background: channelId === c.id ? "var(--accent)" : "var(--field)", color: channelId === c.id ? "#fff" : "var(--text)" }}
              >
                <span className="flex items-center gap-1.5">
                  {c.kind === "global" ? <GlobeIcon size={14} /> : c.kind === "dm" ? <ChatBubbleIcon size={14} /> : <HashIcon size={14} />}
                  {c.name}
                  {c.locked ? <LockIcon size={12} /> : null}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12.5px] font-semibold" style={{ color: "var(--muted)" }}>
            Duration
          </span>
          {[5, 10, 30, 60].map((s) => (
            <button
              key={s}
              onClick={() => setSeconds(s)}
              className="press spring rounded-full px-3 py-1.5 text-[12.5px] font-semibold"
              style={{ background: seconds === s ? "var(--accent)" : "var(--field)", color: seconds === s ? "#fff" : "var(--text)" }}
            >
              {s}s
            </button>
          ))}
        </div>
      </Card>

      {keylogs.length > 0 ? (
        <Card className="mb-3">
          <div className="mb-2 text-[12px] font-bold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
            <span className="flex items-center gap-1.5">
              <BrainIcon size={13} /> Mind Reader feed
            </span>
          </div>
          <div className="space-y-1.5">
            {keylogs.slice(0, 6).map((k) => (
              <div key={`${k.userId}-${k.at}`} className="rounded-[14px] px-3 py-2 text-[13px]" style={{ background: "var(--field)" }}>
                <b>{k.name}</b> <span style={{ color: "var(--muted)" }}>in {k.channelName}:</span>{" "}
                <span className="italic opacity-80">{k.draft || "…"}</span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <SectionTitle>Powers</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        {POWER_LIST.map((p) => (
          <button
            key={p.id}
            onClick={() => trigger(p)}
            className="press spring rounded-[20px] p-3 text-left"
            style={{ background: "var(--card)", border: "1px solid var(--border)" }}
          >
            <div className="text-[10.5px] font-black tracking-wider" style={{ color: "var(--accent)" }}>
              #{p.n}
            </div>
            <div className="text-[14px] font-bold leading-tight">{p.label}</div>
            <div className="text-[11.5px] leading-tight" style={{ color: "var(--muted)" }}>
              {p.desc}
            </div>
          </button>
        ))}
      </div>

      <SectionTitle>Roster</SectionTitle>
      <div className="space-y-2">
        {(data?.users ?? []).map((u) => (
          <Card key={u.id} className="flex items-center gap-3">
            <Avatar user={u} size={38} />
            <div className="min-w-0 flex-1">
              <UserName name={u.name} role={u.role} className="text-[14.5px] font-semibold" />
              <div className="flex items-center gap-1 truncate text-[11.5px]" style={{ color: "var(--muted)" }}>
                <StatusDot tone={u.online ? "online" : "offline"} size={6} />{" "}
                {u.online ? "online" : "offline"}
                {u.shadowbanned ? " · shadowbanned" : ""}
                {u.banned ? " · banned" : ""}
                {u.slowSeconds ? ` · slow ${u.slowSeconds}s` : ""}
                {u.role !== "user" ? ` · ${u.role}` : ""}
              </div>
            </div>
            <Btn small tone="ghost" onClick={() => void run("clearcurse", { targetId: u.id })}>
              Cleanse
            </Btn>
            {u.banned ? (
              <Btn small onClick={() => void run("unban", { targetId: u.id })}>
                Unban
              </Btn>
            ) : null}
          </Card>
        ))}
      </div>

      {/* ---- Parameter sheets ---- */}
      <Sheet open={sheet === "omnicast"} onClose={() => setSheet(null)} title="Omni-Cast">
        <div className="space-y-3 pt-1">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Your decree…"
            className="field w-full rounded-[16px] px-4 py-3 text-[15px] outline-none" />
          <Btn full onClick={() => { void run("omnicast", { text: input }); setSheet(null); }}>
            Take over {target === "all" ? "every screen" : targetUser?.name}
          </Btn>
        </div>
      </Sheet>

      <Sheet open={sheet === "nuke"} onClose={() => setSheet(null)} title="The Nuke">
        <div className="space-y-3 pt-1">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Priority message"
            className="field w-full rounded-[16px] px-4 py-3 text-[15px] outline-none" />
          <Btn full tone="danger" onClick={() => { void run("nuke", { text: input }); setSheet(null); }}>
            <span className="flex items-center justify-center gap-2">
              <RadiationIcon size={16} /> Detonate
            </span>
          </Btn>
        </div>
      </Sheet>

      <Sheet open={sheet === "badge"} onClose={() => setSheet(null)} title="Royal Badge Bestower">
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap gap-2">
            {["Jaber's Right Hand", "Server Legend", "Court Jester", "Verified Human"].map((b) => (
              <button key={b} onClick={() => setInput(b)} className="press spring rounded-full px-3 py-1.5 text-[12.5px] font-semibold"
                style={{ background: input === b ? "var(--accent)" : "var(--field)", color: input === b ? "#fff" : "var(--text)" }}>
                {b}
              </button>
            ))}
          </div>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Custom title"
            className="field w-full rounded-[16px] px-4 py-3 text-[15px] outline-none" />
          <Btn full tone="gold" onClick={() => { void run("badge", { value: input }); setSheet(null); }}>
            <span className="flex items-center justify-center gap-2">
              <CheckIcon size={15} /> Bestow on {targetUser?.name}
            </span>
          </Btn>
          <Btn full tone="ghost" onClick={() => { void run("badge", { value: "" }); setSheet(null); }}>
            Strip all badges
          </Btn>
        </div>
      </Sheet>

      <Sheet open={sheet === "keywords"} onClose={() => setSheet(null)} title="Word-to-Praise Converter">
        <div className="space-y-3 pt-1">
          <p className="text-[13px]" style={{ color: "var(--muted)" }}>
            Comma-separated secret keywords. Any user typing them posts “All Hail Jaber!”.
          </p>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={(data?.keywords ?? []).join(", ") || "e.g. boring, lame"}
            className="field w-full rounded-[16px] px-4 py-3 text-[15px] outline-none" />
          <Btn full onClick={() => { void run("keywords", { value: input.split(",").map((s) => s.trim()).filter(Boolean) }); setSheet(null); }}>
            Arm keywords
          </Btn>
        </div>
      </Sheet>

      <Sheet open={sheet === "doppelganger"} onClose={() => setSheet(null)} title="The Doppelgänger">
        <div className="space-y-3 pt-1">
          <p className="text-[13px]" style={{ color: "var(--muted)" }}>
            Post as <b>{targetUser?.name ?? "…"}</b> in the selected channel.
          </p>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="What they will 'say'…"
            className="field w-full rounded-[16px] px-4 py-3 text-[15px] outline-none" />
          <Btn full onClick={() => { void run("doppelganger", { text: input }); setSheet(null); }}>
            Send as them
          </Btn>
        </div>
      </Sheet>

      <Sheet open={sheet === "chaos"} onClose={() => setSheet(null)} title="UI Chaos Mode">
        <div className="flex gap-2 pt-1">
          <Btn full onClick={() => { void run("chaos", { value: "flip" }); setSheet(null); }}>
            <span className="flex items-center justify-center gap-2">
              <FlipIcon size={16} /> Flip upside down
            </span>
          </Btn>
          <Btn full tone="ghost" onClick={() => { void run("chaos", { value: "spin" }); setSheet(null); }}>
            <span className="flex items-center justify-center gap-2">
              <SpiralIcon size={16} /> Spin forever
            </span>
          </Btn>
        </div>
      </Sheet>

      <Sheet open={sheet === "theme"} onClose={() => setSheet(null)} title="Theme Override">
        <div className="grid grid-cols-2 gap-2 pt-1">
          {THEMES.map((t) => (
            <Btn key={t.id} tone="ghost" onClick={() => { void run("theme", { value: t.id }); setSheet(null); }}>
              <span className="flex items-center justify-center gap-2">
                <ThemeSwatch theme={t.id} size={15} /> {t.label}
              </span>
            </Btn>
          ))}
        </div>
      </Sheet>

      <Sheet open={sheet === "rewind"} onClose={() => setSheet(null)} title="Chat Time Machine">
        <div className="flex gap-2 pt-1">
          {[5, 10, 30].map((m) => (
            <Btn key={m} tone="ghost" onClick={() => { void run("rewind", { value: m }); setSheet(null); }}>
              <span className="flex items-center justify-center gap-1.5">
                <RewindIcon size={15} /> {m} min
              </span>
            </Btn>
          ))}
        </div>
      </Sheet>

      <Sheet open={sheet === "vault"} onClose={() => setSheet(null)} title="Phantom VIP Vault">
        <div className="space-y-3 pt-1">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Vault name"
            className="field w-full rounded-[16px] px-4 py-3 text-[15px] outline-none" />
          <Btn full onClick={async () => { await run("vault", { value: input }); setSheet(null); await refreshChannels(); }}>
            Create invisible vault
          </Btn>
        </div>
      </Sheet>

      <Sheet open={sheet === "privilege"} onClose={() => setSheet(null)} title="Privilege Transfer">
        <div className="space-y-2 pt-1">
          <p className="text-[13px]" style={{ color: "var(--muted)" }}>
            Grant <b>{targetUser?.name ?? "…"}</b> selected powers.
          </p>
          <div className="grid max-h-[46vh] grid-cols-2 gap-1.5 overflow-y-auto">
            {POWER_LIST.map((p) => {
              const on = powers.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => setPowers(on ? powers.filter((x) => x !== p.id) : [...powers, p.id])}
                  className="press spring rounded-[14px] px-3 py-2 text-left text-[12.5px] font-semibold"
                  style={{ background: on ? "var(--accent)" : "var(--field)", color: on ? "#fff" : "var(--text)" }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <Btn full tone="gold" onClick={() => { void run("privilege", { value: powers }); setSheet(null); }}>
            Transfer {powers.length} power(s)
          </Btn>
        </div>
      </Sheet>
    </div>
  );
}
