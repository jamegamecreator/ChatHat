"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, UserName } from "@/components/Logo";
import { Btn, Sheet } from "@/components/ui";
import Whiteboard from "@/components/Whiteboard";
import {
  ArrowUpIcon,
  BoltIcon,
  ChartIcon,
  ChatBubbleIcon,
  CheckIcon,
  ForwardIcon,
  GhostIcon,
  GlobeIcon,
  HashIcon,
  LockIcon,
  PaletteIcon,
  PaperclipIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  PuppetIcon,
  REACTIONS,
  ReactionGlyph,
  RecordIcon,
  ReplyIcon,
  TrashIcon,
  TrophyIcon,
  UnlockIcon,
  VaultIcon,
  MicIcon,
  BrainIcon,
} from "@/components/icons";
import { api, formatDuration, formatTime, uploadBlob, uploadFile } from "@/lib/client/api";
import { useApp } from "@/lib/client/app-context";
import type { ChannelSummary, Message } from "@/lib/client/types";

function waveBars(seed: number, count = 34): number[] {
  const out: number[] = [];
  let x = seed * 9301 + 49297;
  for (let i = 0; i < count; i += 1) {
    x = (x * 9301 + 49297) % 233280;
    out.push(0.25 + (x / 233280) * 0.75);
  }
  return out;
}

function AudioBubble({ message, mine }: { message: Message; mine: boolean }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const bars = useMemo(() => waveBars(message.id), [message.id]);

  return (
    <div className="flex min-w-[210px] items-center gap-3">
      <button
        onClick={() => {
          const el = ref.current;
          if (!el) return;
          if (el.paused) {
            void el.play();
            setPlaying(true);
          } else {
            el.pause();
            setPlaying(false);
          }
        }}
        className="press spring flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        style={{ background: mine ? "rgba(255,255,255,.22)" : "var(--field)" }}
        aria-label={playing ? "Pause" : "Play"}
      >
        {playing ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
      </button>
      <div className="flex h-9 flex-1 items-center gap-[3px]">
        {bars.map((b, i) => (
          <span
            key={i}
            className="w-[3px] rounded-full transition-all"
            style={{
              height: `${b * 100}%`,
              background: i / bars.length <= progress ? "currentColor" : "currentColor",
              opacity: i / bars.length <= progress ? 1 : 0.32,
            }}
          />
        ))}
      </div>
      <span className="w-[38px] shrink-0 text-right text-[11.5px] tabular-nums opacity-70">
        {formatDuration(elapsed || message.durationMs || 0)}
      </span>
      <audio
        ref={ref}
        src={message.mediaUrl ?? undefined}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration && Number.isFinite(el.duration)) setProgress(el.currentTime / el.duration);
          setElapsed(el.currentTime * 1000);
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
          setElapsed(message.durationMs ?? 0);
        }}
        preload="metadata"
      />
    </div>
  );
}

function PollBubble({ message, onVote }: { message: Message; onVote: (option: number) => void }) {
  const meta = message.meta as {
    question?: string;
    options?: string[];
    votes?: Record<string, number[]>;
    answer?: number;
    winnerName?: string;
  };
  const options = meta.options ?? [];
  const votes = meta.votes ?? {};
  const total = Object.values(votes).reduce((sum, v) => sum + v.length, 0) || 0;
  const isTrivia = message.kind === "trivia";

  return (
    <div className="min-w-[240px]">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.16em] opacity-70">
        {isTrivia ? <BoltIcon size={13} /> : <ChartIcon size={13} />}
        {isTrivia ? "Trivia Duel" : "Live Poll"}
      </div>
      <div className="mb-2.5 text-[15px] font-semibold">{meta.question}</div>
      <div className="space-y-1.5">
        {options.map((opt, i) => {
          const count = votes[String(i)]?.length ?? 0;
          const pct = total ? Math.round((count / total) * 100) : 0;
          const correct = isTrivia && meta.answer === i && meta.winnerName;
          return (
            <button
              key={i}
              onClick={() => onVote(i)}
              className="press spring relative w-full overflow-hidden rounded-[14px] px-3 py-2 text-left text-[13.5px] font-medium"
              style={{ background: "rgba(127,127,127,.16)", border: "1px solid var(--border)" }}
            >
              <span
                className="absolute inset-y-0 left-0 transition-all duration-700"
                style={{
                  width: `${pct}%`,
                  background: correct
                    ? "linear-gradient(90deg,#30d15866,#30d15822)"
                    : "linear-gradient(90deg, color-mix(in srgb, var(--accent) 55%, transparent), transparent)",
                }}
              />
              <span className="relative flex justify-between gap-2">
                <span>{opt}</span>
                <span className="tabular-nums opacity-70">{pct}%</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex items-center gap-1 text-[11.5px] opacity-65">
        <span>
          {total} vote{total === 1 ? "" : "s"}
        </span>
        {meta.winnerName ? (
          <span className="flex items-center gap-1">
            · <TrophyIcon size={12} /> {meta.winnerName} won the duel!
          </span>
        ) : null}
      </div>
    </div>
  );
}

function CapsuleBubble({ message, onOpen }: { message: Message; onOpen: () => void }) {
  const unlockAt = message.unlockAt ? new Date(message.unlockAt).getTime() : 0;
  const [left, setLeft] = useState(Math.max(0, unlockAt - Date.now()));

  useEffect(() => {
    if (!message.locked) return;
    const t = setInterval(() => {
      const remaining = Math.max(0, unlockAt - Date.now());
      setLeft(remaining);
      if (remaining === 0) onOpen();
    }, 1000);
    return () => clearInterval(t);
  }, [message.locked, unlockAt, onOpen]);

  if (!message.locked) {
    return (
      <div>
        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.16em] opacity-70">
          <UnlockIcon size={13} /> Time Capsule opened
        </div>
        <div className="whitespace-pre-wrap text-[15px]">{message.body}</div>
        {message.mediaUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={message.mediaUrl} alt="capsule" className="mt-2 max-w-xs rounded-[16px]" />
        ) : null}
      </div>
    );
  }

  const secs = Math.floor(left / 1000);
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;

  return (
    <div className="flex items-center gap-3">
      <div className="glow-ring flex h-14 w-14 items-center justify-center rounded-[18px]" style={{ background: "var(--field)" }}>
        <VaultIcon size={28} />
      </div>
      <div>
        <div className="text-[11px] font-black uppercase tracking-[0.16em] opacity-70">Time Capsule</div>
        <div className="text-[15px] font-semibold tabular-nums">
          {d > 0 ? `${d}d ` : ""}
          {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
        </div>
        <div className="text-[11.5px] opacity-65">unlocks automatically</div>
      </div>
    </div>
  );
}

export default function ChatView({ channel }: { channel: ChannelSummary }) {
  const { me, isOwner, subscribe, toast, channels, connected } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [typing, setTyping] = useState<{ userId: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<Message | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [forwarding, setForwarding] = useState<Message | null>(null);
  const [composerSheet, setComposerSheet] = useState<null | "poll" | "capsule">(null);
  const [board, setBoard] = useState(false);
  const [locked, setLocked] = useState(channel.locked);
  const [recording, setRecording] = useState(false);
  const [recordMs, setRecordMs] = useState(0);
  const [sending, setSending] = useState(false);
  const [spyDrafts, setSpyDrafts] = useState<{ name: string; draft: string }[]>([]);

  const listRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAt = useRef(0);
  const lastIdRef = useRef(0);

  const scrollToBottom = useCallback((smooth = true) => {
    const el = listRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    });
  }, []);

  /** True when the user is already parked near the bottom of the transcript. */
  const isNearBottom = useCallback(() => {
    const el = listRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 160;
  }, []);

  /** Merge incoming messages into state without dropping or duplicating anything. */
  const mergeMessages = useCallback(
    (incoming: Message[]) => {
      if (incoming.length === 0) return;
      // Ids are monotonic, so anything above the high-water mark is brand new.
      const highest = incoming.reduce((max, m) => Math.max(max, m.id), 0);
      const hasNew = highest > lastIdRef.current;
      const stick = isNearBottom();
      lastIdRef.current = Math.max(lastIdRef.current, highest);

      setMessages((prev) => {
        const map = new Map(prev.map((m) => [m.id, m]));
        let changed = false;
        for (const msg of incoming) {
          const existing = map.get(msg.id);
          if (
            !existing ||
            existing.body !== msg.body ||
            existing.locked !== msg.locked ||
            existing.mediaUrl !== msg.mediaUrl ||
            JSON.stringify(existing.reactions) !== JSON.stringify(msg.reactions) ||
            JSON.stringify(existing.meta) !== JSON.stringify(msg.meta)
          ) {
            map.set(msg.id, msg);
            changed = true;
          }
        }
        if (!changed) return prev;
        return [...map.values()].sort((a, b) => a.id - b.id);
      });

      if (hasNew && stick) scrollToBottom();
    },
    [isNearBottom, scrollToBottom],
  );

  /** Full refresh — authoritative, also picks up deletions and edits. */
  const load = useCallback(
    async (initial = false) => {
      try {
        const res = await api<{
          messages: Message[];
          typing: { userId: number; name: string }[];
          channel: { locked: boolean };
        }>(`/api/messages?channelId=${channel.id}`);
        const stick = initial || isNearBottom();
        setMessages(res.messages);
        lastIdRef.current = res.messages.reduce((max, m) => Math.max(max, m.id), 0);
        setTyping(res.typing ?? []);
        setLocked(res.channel.locked);
        setLoading(false);
        if (stick) scrollToBottom(!initial);
      } catch (err) {
        setLoading(false);
        if (initial) toast(err instanceof Error ? err.message : "Could not load messages", "danger");
      }
    },
    [channel.id, isNearBottom, scrollToBottom, toast],
  );

  /** Cheap incremental sync — the safety net when the live stream is blocked. */
  const loadDelta = useCallback(async () => {
    const res = await api<{
      messages: Message[];
      typing: { userId: number; name: string }[];
      channel: { locked: boolean };
    }>(`/api/messages?channelId=${channel.id}&after=${lastIdRef.current}`);
    mergeMessages(res.messages);
    setTyping(res.typing ?? []);
    setLocked(res.channel.locked);
  }, [channel.id, mergeMessages]);

  useEffect(() => {
    setLoading(true);
    setMessages([]);
    lastIdRef.current = 0;
    void load(true);
  }, [load]);

  // Polling fallback: guarantees messages arrive even if SSE is buffered by a
  // proxy, the tab was backgrounded, or the socket silently died.
  useEffect(() => {
    let busy = false;
    let ticks = 0;
    // Poll hard when the socket is down, gently when it is healthy.
    const period = connected ? 6000 : 2000;
    const fullEvery = Math.ceil(24000 / period);
    const tick = async () => {
      if (busy || typeof document === "undefined" || document.hidden) return;
      busy = true;
      ticks += 1;
      try {
        // Periodic full reconcile so deletions/edits converge too.
        if (ticks % fullEvery === 0) await load();
        else await loadDelta();
      } catch {
        /* offline or transient — next tick retries */
      } finally {
        busy = false;
      }
    };
    const interval = setInterval(tick, period);
    const onVisible = () => {
      if (!document.hidden) void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [load, loadDelta, connected]);

  useEffect(() => {
    const unsub = subscribe((ev) => {
      const p = ev.payload as Record<string, unknown>;
      if (ev.type === "message" && Number(p.channelId) === channel.id) {
        mergeMessages([p.message as Message]);
      } else if (ev.type === "message:update" && Number(p.channelId) === channel.id) {
        mergeMessages([p.message as Message]);
      } else if (ev.type === "message:delete" && Number(p.channelId) === channel.id) {
        setMessages((prev) => prev.filter((m) => m.id !== Number(p.id)));
      } else if (ev.type === "chat:reload" && Number(p.channelId) === channel.id) {
        void load();
      } else if (ev.type === "typing" && Number(p.channelId) === channel.id) {
        setTyping((p.users as { userId: number; name: string }[]) ?? []);
      } else if (ev.type === "channel:update" && Number(p.channelId) === channel.id) {
        setLocked(Boolean(p.locked));
      } else if (ev.type === "keylog" && Number(p.channelId) === channel.id) {
        const name = String(p.name);
        const draft = String(p.draft ?? "");
        setSpyDrafts((prev) => {
          const rest = prev.filter((d) => d.name !== name);
          return draft ? [{ name, draft }, ...rest].slice(0, 3) : rest;
        });
      }
    });
    return unsub;
  }, [channel.id, subscribe, load, mergeMessages]);

  const pingTyping = useCallback(
    (draft: string) => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => {
        void api("/api/typing", { method: "POST", json: { channelId: channel.id, draft } }).catch(() => {});
      }, 220);
    },
    [channel.id],
  );

  const send = useCallback(
    async (payload: Record<string, unknown>) => {
      setSending(true);
      try {
        const res = await api<{ messages: Message[] }>("/api/messages", {
          method: "POST",
          json: { channelId: channel.id, ...payload },
        });
        setText("");
        setReply(null);
        // Show it immediately — never wait on the socket round-trip.
        mergeMessages(res.messages ?? []);
        scrollToBottom();
        void api("/api/typing", { method: "POST", json: { channelId: channel.id, draft: "" } }).catch(() => {});
        void loadDelta().catch(() => {});
      } catch (err) {
        toast(err instanceof Error ? err.message : "Message failed", "danger");
      } finally {
        setSending(false);
      }
    },
    [channel.id, mergeMessages, loadDelta, scrollToBottom, toast],
  );

  async function onPickFile(file: File) {
    try {
      toast("Uploading…", "info");
      const up = await uploadFile(file);
      const kind = up.mime.startsWith("image/") ? "image" : up.mime.startsWith("video/") ? "video" : "file";
      await send({ kind, mediaUrl: up.url, mediaMime: up.mime, mediaName: up.name, body: "" });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed", "danger");
    }
  }

  async function toggleRecord() {
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      startedAt.current = Date.now();
      rec.ondataavailable = (e) => chunksRef.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        const ms = Date.now() - startedAt.current;
        if (ms < 500) return;
        try {
          const up = await uploadBlob(blob, "voice-note.webm");
          await send({ kind: "audio", mediaUrl: up.url, mediaMime: up.mime, durationMs: ms, body: "" });
        } catch (err) {
          toast(err instanceof Error ? err.message : "Could not send voice note", "danger");
        }
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
      setRecordMs(0);
    } catch {
      toast("Microphone permission denied", "danger");
    }
  }

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setRecordMs(Date.now() - startedAt.current), 200);
    return () => clearInterval(t);
  }, [recording]);

  async function react(id: number, emoji: string) {
    setActive(null);
    try {
      await api(`/api/messages/${id}`, { method: "PATCH", json: { op: "react", emoji } });
    } catch {
      toast("Could not react", "danger");
    }
  }

  const patternClass =
    channel.theme === "matrix"
      ? "pattern-matrix"
      : channel.theme === "grid"
        ? "pattern-grid"
        : channel.theme === "stars"
          ? "pattern-stars"
          : "";

  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);

  return (
    <div className={`relative flex h-full flex-col overflow-hidden ${patternClass}`}>
      {locked ? (
        <div className="relative z-10 mx-4 mt-1 flex items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-center text-[12px] font-semibold"
          style={{ borderColor: "var(--border)", background: "var(--field)" }}>
          <LockIcon size={13} /> Channel frozen by the Owner
        </div>
      ) : null}

      <div ref={listRef} className="no-scrollbar relative z-[1] flex-1 space-y-1.5 overflow-y-auto px-3 pb-3 pt-2">
        {loading ? (
          <div className="flex h-full items-center justify-center text-[13px]" style={{ color: "var(--muted)" }}>
            Loading conversation…
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-8 text-center">
            <span style={{ color: "var(--muted)" }}>
              <ChatBubbleIcon size={40} strokeWidth={1.3} />
            </span>
            <div className="text-[15px] font-semibold">No messages yet</div>
            <div className="text-[13px]" style={{ color: "var(--muted)" }}>
              Say hello and start the conversation.
            </div>
          </div>
        ) : (
          messages.map((m, i) => {
            const mine = m.userId === me.id;
            const prev = messages[i - 1];
            const grouped = prev && prev.userId === m.userId && !mine;
            const parent = m.replyToId ? byId.get(m.replyToId) : null;
            const isSystem = m.kind === "system";
            if (isSystem) {
              return (
                <div key={m.id} className="my-2 text-center text-[12px]" style={{ color: "var(--muted)" }}>
                  {m.body}
                </div>
              );
            }
            return (
              <div key={m.id} className={`gravity-item animate-bubble flex gap-2 ${mine ? "justify-end" : "justify-start"}`}
                style={{ ["--spin" as string]: `${((m.id % 7) - 3) * 12}deg` }}>
                {!mine ? (
                  <div className="w-8 shrink-0 self-end">
                    {!grouped ? (
                      <Avatar user={{ name: m.authorName, avatar: m.authorAvatar, status: "chilling" }} size={30} showAura={false} />
                    ) : null}
                  </div>
                ) : null}

                <div className={`flex max-w-[78%] flex-col ${mine ? "items-end" : "items-start"}`}>
                  {!mine && !grouped ? (
                    <div className="mb-0.5 flex items-center gap-1 px-1 text-[11.5px] font-semibold" style={{ color: "var(--muted)" }}>
                      <UserName name={m.authorName} role={m.authorRole} />
                      {m.authorBadges?.slice(0, 2).map((b) => (
                        <span key={b} className="rounded-full px-1.5 py-[1px] text-[9.5px] font-bold"
                          style={{ background: "linear-gradient(90deg,#fbbf24,#f59e0b)", color: "#3a2600" }}>
                          {b}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActive(active === m.id ? null : m.id)}
                    className="spring cursor-pointer text-left"
                  >
                    <div
                      className="rounded-[20px] px-3.5 py-2.5 text-[15px] leading-[1.35] shadow-[0_2px_10px_-4px_rgba(0,0,0,.35)]"
                      style={
                        mine
                          ? { background: "var(--bubble-out)", color: "var(--bubble-out-text)" }
                          : { background: "var(--bubble-in)", color: "var(--bubble-in-text)", border: "1px solid var(--border)" }
                      }
                    >
                      {parent ? (
                        <div className="mb-1.5 rounded-[12px] border-l-2 px-2 py-1 text-[12px] opacity-80"
                          style={{ borderColor: "currentColor", background: "rgba(127,127,127,.14)" }}>
                          <span className="font-semibold">{parent.authorName}: </span>
                          {parent.body.slice(0, 80) || (parent.mediaUrl ? "media" : "")}
                        </div>
                      ) : null}

                      {m.kind === "image" && m.mediaUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.mediaUrl}
                          alt={m.mediaName ?? "image"}
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightbox(m.mediaUrl);
                          }}
                          className="max-w-xs cursor-zoom-in rounded-[16px] object-cover sm:max-w-md"
                        />
                      ) : null}

                      {m.kind === "video" && m.mediaUrl ? (
                        <video src={m.mediaUrl} controls className="max-w-xs rounded-[16px] sm:max-w-md" />
                      ) : null}

                      {m.kind === "audio" && m.mediaUrl ? (
                        <div onClick={(e) => e.stopPropagation()}>
                          <AudioBubble message={m} mine={mine} />
                        </div>
                      ) : null}

                      {m.kind === "file" && m.mediaUrl ? (
                        <a href={m.mediaUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 underline-offset-2 hover:underline">
                          <PaperclipIcon size={15} />
                          <span className="max-w-[200px] truncate">{m.mediaName}</span>
                        </a>
                      ) : null}

                      {m.kind === "poll" || m.kind === "trivia" ? (
                        <div onClick={(e) => e.stopPropagation()}>
                          <PollBubble
                            message={m}
                            onVote={(option) => {
                              void api(`/api/messages/${m.id}`, { method: "PATCH", json: { op: "vote", option } });
                            }}
                          />
                        </div>
                      ) : null}

                      {m.kind === "capsule" ? (
                        <div onClick={(e) => e.stopPropagation()}>
                          <CapsuleBubble message={m} onOpen={() => void load()} />
                        </div>
                      ) : null}

                      {m.body && m.kind !== "capsule" ? <div className="whitespace-pre-wrap break-words">{m.body}</div> : null}

                      <div className="mt-0.5 flex items-center justify-end gap-1 text-[10.5px] opacity-60">
                        {m.shadow ? (
                          <span title="Shadow realm" className="inline-flex">
                            <GhostIcon size={11} />
                          </span>
                        ) : null}
                        {formatTime(m.createdAt)}
                      </div>
                    </div>
                  </div>

                  {Object.keys(m.reactions ?? {}).length > 0 ? (
                    <div className="-mt-1.5 flex gap-1 px-1">
                      {Object.entries(m.reactions).map(([emoji, ids]) => (
                        <button
                          key={emoji}
                          onClick={() => void react(m.id, emoji)}
                          className="press spring flex items-center gap-1 rounded-full border px-1.5 py-[2px] text-[11px]"
                          style={{ background: "var(--card-solid)", borderColor: "var(--border)" }}
                        >
                          <ReactionGlyph id={emoji} size={13} />
                          {ids.length}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {active === m.id ? (
                    <div className="animate-pop mt-1 flex flex-wrap items-center gap-1 rounded-full border px-2 py-1 text-[13px]"
                      style={{ background: "var(--card-solid)", borderColor: "var(--border)" }}>
                      {REACTIONS.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => void react(m.id, r.id)}
                          className="press spring px-1 py-0.5"
                          aria-label={r.label}
                          title={r.label}
                        >
                          <r.Icon size={19} />
                        </button>
                      ))}
                      <span className="mx-1 h-4 w-px" style={{ background: "var(--border)" }} />
                      <button className="press flex items-center gap-1 px-1.5 text-[12px] font-semibold" onClick={() => { setReply(m); setActive(null); }}>
                        <ReplyIcon size={13} /> Reply
                      </button>
                      <button className="press flex items-center gap-1 px-1.5 text-[12px] font-semibold" onClick={() => { setForwarding(m); setActive(null); }}>
                        <ForwardIcon size={13} /> Forward
                      </button>
                      {(mine || isOwner) && (
                        <button
                          className="press flex items-center gap-1 px-1.5 text-[12px] font-semibold text-red-500"
                          onClick={() => {
                            setActive(null);
                            void api(`/api/messages/${m.id}`, { method: "PATCH", json: { op: "delete" } });
                          }}
                        >
                          <TrashIcon size={13} /> Delete
                        </button>
                      )}
                      {isOwner && !mine ? (
                        <button
                          className="press flex items-center gap-1 px-1.5 text-[12px] font-semibold"
                          style={{ color: "var(--accent-2)" }}
                          onClick={() => {
                            const next = window.prompt("Puppeteer — rewrite this message:", m.body);
                            setActive(null);
                            if (next !== null) {
                              void api("/api/admin/action", { method: "POST", json: { action: "puppeteer", messageId: m.id, text: next } });
                            }
                          }}
                        >
                          <PuppetIcon size={13} /> Puppeteer
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })
        )}

        {typing.length > 0 ? (
          <div className="flex items-center gap-2 px-2 pt-1">
            <div className="flex items-center gap-1 rounded-[18px] border px-3 py-2"
              style={{ background: "var(--bubble-in)", borderColor: "var(--border)" }}>
              {[0, 1, 2].map((i) => (
                <span key={i} className="dot h-1.5 w-1.5 rounded-full" style={{ background: "var(--muted)", animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
            <span className="text-[12px]" style={{ color: "var(--muted)" }}>
              {typing.map((t) => t.name).join(", ")} {typing.length === 1 ? "is" : "are"} typing…
            </span>
          </div>
        ) : null}
      </div>

      {/* Composer */}
      <div className="relative z-10 px-3 pb-[92px] pt-1">
        {reply ? (
          <div className="mb-1.5 flex items-center justify-between gap-2 rounded-[16px] border px-3 py-2 text-[12.5px]"
            style={{ background: "var(--field)", borderColor: "var(--border)" }}>
            <span className="min-w-0 truncate">
              Replying to <b>{reply.authorName}</b>: {reply.body.slice(0, 60)}
            </span>
            <button onClick={() => setReply(null)} className="press text-[12px] font-semibold" style={{ color: "var(--accent)" }}>
              Cancel
            </button>
          </div>
        ) : null}

        {isOwner && spyDrafts.length > 0 ? (
          <div className="mb-1 space-y-0.5 px-2">
            {spyDrafts.map((d) => (
              <div key={d.name} className="flex items-center gap-1.5 truncate text-[11.5px] italic opacity-45">
                <BrainIcon size={12} /> {d.name} is typing: “{d.draft}”
              </div>
            ))}
          </div>
        ) : null}

        <div className="glass flex items-end gap-1.5 rounded-[24px] p-1.5">
          <button
            onClick={() => fileRef.current?.click()}
            className="press spring flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[17px]"
            style={{ background: "var(--field)" }}
            title="Attach media"
            aria-label="Attach media"
          >
            <PlusIcon size={18} />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*,audio/*,.pdf,.txt,.zip"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onPickFile(f);
              e.target.value = "";
            }}
          />
          <textarea
            value={text}
            rows={1}
            onChange={(e) => {
              setText(e.target.value);
              pingTyping(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (text.trim()) void send({ body: text, replyToId: reply?.id });
              }
            }}
            placeholder={locked && !isOwner ? "Channel frozen…" : recording ? "Recording…" : "iMessage"}
            disabled={locked && !isOwner}
            className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-2 text-[15.5px] outline-none"
            style={{ color: "var(--text)" }}
          />
          <button
            onClick={() => setComposerSheet("poll")}
            className="press spring flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px]"
            style={{ background: "var(--field)" }}
            title="Poll / Trivia"
            aria-label="Create poll or trivia"
          >
            <ChartIcon size={17} />
          </button>
          <button
            onClick={() => setComposerSheet("capsule")}
            className="press spring flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px]"
            style={{ background: "var(--field)" }}
            title="Time capsule"
            aria-label="Time capsule"
          >
            <VaultIcon size={17} />
          </button>
          <button
            onClick={() => setBoard(true)}
            className="press spring hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] sm:flex"
            style={{ background: "var(--field)" }}
            title="Whiteboard & code canvas"
            aria-label="Whiteboard and code canvas"
          >
            <PaletteIcon size={17} />
          </button>
          {text.trim() ? (
            <button
              onClick={() => void send({ body: text, replyToId: reply?.id })}
              disabled={sending}
              className="press spring flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
              style={{ background: "var(--accent)" }}
              aria-label="Send message"
            >
              <ArrowUpIcon size={18} />
            </button>
          ) : (
            <button
              onClick={() => void toggleRecord()}
              className="press spring flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-semibold tabular-nums"
              style={{ background: recording ? "#ff453a" : "var(--field)", color: recording ? "#fff" : "var(--text)" }}
              aria-label={recording ? "Stop recording" : "Record voice note"}
            >
              {recording ? (
                <>
                  <RecordIcon size={11} />
                  {formatDuration(recordMs)}
                </>
              ) : (
                <MicIcon size={17} />
              )}
            </button>
          )}
        </div>
      </div>

      {lightbox ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-6 animate-fade" onClick={() => setLightbox(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="preview" className="max-h-full max-w-full rounded-[20px] object-contain" />
        </div>
      ) : null}

      <Sheet open={Boolean(forwarding)} onClose={() => setForwarding(null)} title="Forward to…">
        <div className="space-y-2 pt-1">
          {channels.map((c) => (
            <button
              key={c.id}
              onClick={async () => {
                const m = forwarding;
                setForwarding(null);
                if (!m) return;
                try {
                  await api("/api/messages", {
                    method: "POST",
                    json: {
                      channelId: c.id,
                      kind: m.kind === "capsule" ? "text" : m.kind,
                      body: m.body ? `Forwarded: ${m.body}` : "",
                      mediaUrl: m.mediaUrl,
                      mediaMime: m.mediaMime,
                      mediaName: m.mediaName,
                      durationMs: m.durationMs,
                    },
                  });
                  toast(`Forwarded to ${c.kind === "dm" ? c.dmPeer?.name : c.name}`, "success");
                } catch (err) {
                  toast(err instanceof Error ? err.message : "Forward failed", "danger");
                }
              }}
              className="press spring flex w-full items-center gap-3 rounded-[18px] px-3.5 py-3 text-left"
              style={{ background: "var(--field)", border: "1px solid var(--border)" }}
            >
              <span style={{ color: "var(--muted)" }}>
                {c.kind === "global" ? <GlobeIcon size={19} /> : c.kind === "dm" ? <ChatBubbleIcon size={19} /> : <HashIcon size={19} />}
              </span>
              <span className="font-semibold">{c.kind === "dm" ? c.dmPeer?.name ?? "Direct Message" : c.name}</span>
            </button>
          ))}
        </div>
      </Sheet>

      <PollSheet
        open={composerSheet === "poll"}
        onClose={() => setComposerSheet(null)}
        onSubmit={(payload) => {
          setComposerSheet(null);
          void send(payload);
        }}
      />
      <CapsuleSheet
        open={composerSheet === "capsule"}
        onClose={() => setComposerSheet(null)}
        onSubmit={(payload) => {
          setComposerSheet(null);
          void send(payload);
        }}
      />

      <Sheet open={board} onClose={() => setBoard(false)} title="Canvas & Code" maxHeight="92vh">
        <Whiteboard channelId={channel.id} />
      </Sheet>
    </div>
  );
}

function PollSheet({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => void;
}) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [trivia, setTrivia] = useState(false);
  const [answer, setAnswer] = useState(0);

  return (
    <Sheet open={open} onClose={onClose} title={trivia ? "Trivia Duel" : "Live Poll"}>
      <div className="space-y-3 pt-1">
        <div className="flex gap-2">
          <Btn small tone={trivia ? "ghost" : "accent"} onClick={() => setTrivia(false)}>
            <span className="flex items-center gap-1.5">
              <ChartIcon size={14} /> Poll
            </span>
          </Btn>
          <Btn small tone={trivia ? "accent" : "ghost"} onClick={() => setTrivia(true)}>
            <span className="flex items-center gap-1.5">
              <BoltIcon size={14} /> Trivia
            </span>
          </Btn>
        </div>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Question"
          className="field w-full rounded-[16px] px-4 py-3 text-[15px] outline-none"
        />
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              value={opt}
              onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
              placeholder={`Option ${i + 1}`}
              className="field w-full rounded-[16px] px-4 py-2.5 text-[15px] outline-none"
            />
            {trivia ? (
              <button
                onClick={() => setAnswer(i)}
                className="press spring shrink-0 rounded-full px-3 py-2 text-[12px] font-semibold"
                style={{ background: answer === i ? "#30d158" : "var(--field)", color: answer === i ? "#04210d" : "var(--muted)" }}
                aria-label="Mark as correct answer"
              >
                <CheckIcon size={13} />
              </button>
            ) : null}
          </div>
        ))}
        {options.length < 4 ? (
          <Btn tone="ghost" small onClick={() => setOptions([...options, ""])}>
            + Add option
          </Btn>
        ) : null}
        <Btn
          full
          onClick={() => {
            const clean = options.map((o) => o.trim()).filter(Boolean);
            if (!question.trim() || clean.length < 2) return;
            onSubmit({
              kind: trivia ? "trivia" : "poll",
              body: "",
              meta: { question: question.trim(), options: clean, votes: {}, ...(trivia ? { answer } : {}) },
            });
            setQuestion("");
            setOptions(["", ""]);
          }}
        >
          Post {trivia ? "duel" : "poll"}
        </Btn>
      </div>
    </Sheet>
  );
}

function CapsuleSheet({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => void;
}) {
  const [body, setBody] = useState("");
  const [minutes, setMinutes] = useState(5);
  const [media, setMedia] = useState<{ url: string; mime: string } | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <Sheet open={open} onClose={onClose} title="Time Capsule">
      <div className="space-y-3 pt-1">
        <p className="text-[13px]" style={{ color: "var(--muted)" }}>
          Lock a message inside a glowing vector safe. It opens for everyone automatically at the set time.
        </p>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Message from the future…"
          className="field w-full rounded-[16px] px-4 py-3 text-[15px] outline-none"
        />
        <label className="press spring flex cursor-pointer items-center justify-between rounded-[16px] px-4 py-3"
          style={{ background: "var(--field)", border: "1px solid var(--border)" }}>
          <span className="flex items-center gap-1.5 text-[14px] font-semibold">
            {media ? (
              <>
                <CheckIcon size={14} /> Media attached
              </>
            ) : (
              "Attach media (optional)"
            )}
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setBusy(true);
              try {
                const up = await uploadFile(f);
                setMedia({ url: up.url, mime: up.mime });
              } finally {
                setBusy(false);
              }
            }}
          />
          <PaperclipIcon size={16} />
        </label>
        <div className="flex items-center gap-2">
          {[1, 5, 15, 60, 1440].map((m) => (
            <button
              key={m}
              onClick={() => setMinutes(m)}
              className="press spring rounded-full px-3 py-1.5 text-[12.5px] font-semibold"
              style={{ background: minutes === m ? "var(--accent)" : "var(--field)", color: minutes === m ? "#fff" : "var(--text)" }}
            >
              {m < 60 ? `${m}m` : m === 60 ? "1h" : "1d"}
            </button>
          ))}
        </div>
        <Btn
          full
          disabled={busy || (!body.trim() && !media)}
          onClick={() => {
            onSubmit({
              kind: "capsule",
              body,
              mediaUrl: media?.url,
              mediaMime: media?.mime,
              unlockAt: new Date(Date.now() + minutes * 60_000).toISOString(),
            });
            setBody("");
            setMedia(null);
          }}
        >
          <span className="flex items-center justify-center gap-2">
            <VaultIcon size={16} /> Seal capsule
          </span>
        </Btn>
      </div>
    </Sheet>
  );
}
