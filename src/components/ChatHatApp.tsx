"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AdminPanel from "@/components/AdminPanel";
import ChannelsView from "@/components/ChannelsView";
import ChatView from "@/components/ChatView";
import EffectsLayer from "@/components/EffectsLayer";
import FriendsView from "@/components/FriendsView";
import JaberIntro from "@/components/JaberIntro";
import Login from "@/components/Login";
import { Avatar, HatLogo, UserName } from "@/components/Logo";
import { ChevronLeftIcon, CrownIcon, GlobeIcon, HashIcon, PeopleIcon } from "@/components/icons";
import ProfileSheet from "@/components/ProfileSheet";
import { api, getToken, setToken } from "@/lib/client/api";
import { AppContext, type KeylogEntry } from "@/lib/client/app-context";
import type { ChannelSummary, PublicUser, RealtimeEvent } from "@/lib/client/types";

type Tab = "global" | "channels" | "friends" | "admin";
type Toast = { id: number; text: string; tone: string };

const TABS: { id: Tab; label: string; Icon: (p: { size?: number }) => React.JSX.Element }[] = [
  { id: "global", label: "Global", Icon: GlobeIcon },
  { id: "channels", label: "Channels", Icon: HashIcon },
  { id: "friends", label: "Friends", Icon: PeopleIcon },
  { id: "admin", label: "Owner", Icon: CrownIcon },
];

export default function ChatHatApp() {
  const [me, setMe] = useState<PublicUser | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [booting, setBooting] = useState(true);
  const [intro, setIntro] = useState(false);
  const [tab, setTab] = useState<Tab>("global");
  const [channels, setChannels] = useState<ChannelSummary[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<number | null>(null);
  const [presence, setPresence] = useState<PublicUser[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [theme, setThemeState] = useState("light");
  const [rootClass, setRootClass] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [keylogs, setKeylogs] = useState<KeylogEntry[]>([]);
  const [zen, setZen] = useState(false);
  const [innerCircle, setInnerCircle] = useState<number[]>([]);
  const [connected, setConnected] = useState(false);

  const listeners = useRef(new Set<(ev: RealtimeEvent) => void>());
  const esRef = useRef<EventSource | null>(null);
  const activeRef = useRef<number | null>(null);
  const zenRef = useRef({ zen, innerCircle });
  zenRef.current = { zen, innerCircle };
  const myIdRef = useRef<number | null>(null);
  myIdRef.current = me?.id ?? null;

  const toast = useCallback((text: string, tone = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3600);
  }, []);

  const subscribe = useCallback((fn: (ev: RealtimeEvent) => void) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  const setTheme = useCallback((next: string) => {
    setThemeState(next);
    if (typeof document !== "undefined") document.documentElement.dataset.theme = next;
  }, []);

  useEffect(() => {
    // Requirement: always boot into the Simple White theme.
    if (typeof document !== "undefined") document.documentElement.dataset.theme = "light";
  }, []);

  const refreshChannels = useCallback(async () => {
    try {
      const res = await api<{ channels: ChannelSummary[] }>("/api/channels");
      setChannels(res.channels);
      const global = res.channels.find((c) => c.kind === "global");
      setActiveChannelId((prev) => prev ?? global?.id ?? null);
    } catch {
      /* silent */
    }
  }, []);

  const logout = useCallback(() => {
    esRef.current?.close();
    setToken(null);
    setMe(null);
    setProfileOpen(false);
    setTab("global");
    setChannels([]);
    setActiveChannelId(null);
  }, []);

  // -------- session restore --------
  useEffect(() => {
    void (async () => {
      if (!getToken()) {
        setBooting(false);
        return;
      }
      try {
        const res = await api<{ user: PublicUser; isOwner: boolean }>("/api/auth/me");
        setMe(res.user);
        setIsOwner(res.isOwner);
        if (res.isOwner && !window.sessionStorage.getItem("chathat.intro")) {
          window.sessionStorage.setItem("chathat.intro", "1");
          setIntro(true);
        }
      } catch {
        setToken(null);
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  // -------- realtime stream --------
  const myId = me?.id ?? null;
  useEffect(() => {
    if (!myId) return;
    let stopped = false;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let watchdog: ReturnType<typeof setInterval> | null = null;
    let lastBeat = Date.now();

    const connect = () => {
      if (stopped) return;
      const token = getToken();
      if (!token) return;
      const es = new EventSource(`/api/stream?token=${encodeURIComponent(token)}`);
      esRef.current = es;
      es.onopen = () => {
        lastBeat = Date.now();
        setConnected(true);
      };
      es.onmessage = (event) => {
        lastBeat = Date.now();
        try {
          const parsed = JSON.parse(event.data) as RealtimeEvent;
          handleEvent(parsed);
          listeners.current.forEach((fn) => fn(parsed));
        } catch {
          /* ignore malformed frame */
        }
      };
      es.onerror = () => {
        setConnected(false);
        es.close();
        if (!stopped) retry = setTimeout(connect, 2200);
      };
    };

    // If no frame or heartbeat lands for 45s the socket is dead in the water
    // (proxy buffering, sleeping tab, dropped link) — force a clean reconnect.
    watchdog = setInterval(() => {
      if (stopped) return;
      if (Date.now() - lastBeat > 45000) {
        lastBeat = Date.now();
        setConnected(false);
        esRef.current?.close();
        connect();
      }
    }, 15000);

    const handleEvent = (ev: RealtimeEvent) => {
      const p = ev.payload as Record<string, unknown>;
      switch (ev.type) {
        case "presence":
          setPresence((p.users as PublicUser[]) ?? []);
          break;
        case "user:update": {
          const u = p.user as PublicUser;
          setMe((prev) => (prev && prev.id === u.id ? u : prev));
          setPresence((prev) => prev.map((x) => (x.id === u.id ? u : x)));
          break;
        }
        case "keylog":
          setKeylogs((prev) =>
            [
              {
                userId: Number(p.userId),
                name: String(p.name),
                channelName: String(p.channelName),
                draft: String(p.draft ?? ""),
                at: Date.now(),
              },
              ...prev.filter((k) => k.userId !== Number(p.userId)),
            ].slice(0, 12),
          );
          break;
        case "channels:refresh":
          void refreshChannels();
          break;
        case "friend:request":
          toast(`${(p.from as PublicUser)?.name} sent you a friend request`, "info");
          break;
        case "force:logout":
          toast(String(p.reason ?? "Session ended"), "danger");
          setTimeout(() => logout(), 1200);
          break;
        case "message": {
          const msg = p.message as { channelId: number; userId: number; authorName: string; body: string };
          if (msg.channelId !== activeRef.current && msg.userId !== myIdRef.current) {
            const { zen: zenOn, innerCircle: circle } = zenRef.current;
            if (!zenOn || circle.includes(msg.userId)) {
              toast(`${msg.authorName}: ${msg.body.slice(0, 40) || "sent media"}`, "info");
            }
          }
          break;
        }
        default:
          break;
      }
    };

    connect();
    void refreshChannels();
    return () => {
      stopped = true;
      if (retry) clearTimeout(retry);
      if (watchdog) clearInterval(watchdog);
      esRef.current?.close();
    };
  }, [myId, refreshChannels, toast, logout]);

  useEffect(() => {
    activeRef.current = activeChannelId;
  }, [activeChannelId]);

  // Fallback sync for the channel/DM list when the live stream is unavailable.
  useEffect(() => {
    if (!myId) return;
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void refreshChannels();
    }, 12000);
    return () => clearInterval(interval);
  }, [myId, refreshChannels]);

  const openChannel = useCallback((id: number) => {
    setActiveChannelId(id);
    setTab("global");
  }, []);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? channels.find((c) => c.kind === "global") ?? null,
    [channels, activeChannelId],
  );

  const ctxValue = useMemo(
    () =>
      me
        ? {
            me,
            isOwner,
            setMe: (u: PublicUser) => setMe(u),
            logout,
            channels,
            refreshChannels,
            activeChannelId,
            openChannel,
            presence,
            subscribe,
            toast,
            theme,
            setTheme,
            keylogs,
            zen,
            setZen,
            innerCircle,
            setInnerCircle,
            connected,
          }
        : null,
    [
      me,
      isOwner,
      logout,
      channels,
      refreshChannels,
      activeChannelId,
      openChannel,
      presence,
      subscribe,
      toast,
      theme,
      setTheme,
      keylogs,
      zen,
      innerCircle,
      connected,
    ],
  );

  if (booting) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3">
        <div className="glow-ring rounded-[22px] p-2" style={{ background: "var(--field)" }}>
          <HatLogo size={46} />
        </div>
        <p className="text-[13px]" style={{ color: "var(--muted)" }}>
          Warming up ChatHat…
        </p>
      </div>
    );
  }

  if (!me || !ctxValue) {
    return (
      <Login
        onDone={({ user, isOwner: owner }) => {
          setMe(user);
          setIsOwner(owner);
          if (owner) {
            window.sessionStorage.setItem("chathat.intro", "1");
            setIntro(true);
          }
        }}
      />
    );
  }

  const visibleTabs = TABS.filter((t) => t.id !== "admin" || isOwner || me.role === "admin");
  const headerTitle =
    activeChannel?.kind === "dm"
      ? activeChannel.dmPeer?.name ?? "Direct Message"
      : activeChannel?.kind === "global"
        ? "ChatHat"
        : activeChannel?.name ?? "ChatHat";

  return (
    <AppContext.Provider value={ctxValue}>
      {intro ? <JaberIntro onDone={() => setIntro(false)} /> : null}

      <div className={`relative min-h-dvh ${rootClass}`}>
        {/* iOS navigation bar */}
        <header className="glass-strong fixed inset-x-0 top-0 z-50 flex h-[60px] items-center justify-between px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            {tab === "global" && activeChannel && activeChannel.kind !== "global" ? (
              <button
                onClick={() => setActiveChannelId(channels.find((c) => c.kind === "global")?.id ?? null)}
                className="press spring -ml-1 flex h-8 w-8 items-center justify-center rounded-full"
                style={{ color: "var(--accent)" }}
                aria-label="Back to Global Chat"
              >
                <ChevronLeftIcon size={22} />
              </button>
            ) : (
              <HatLogo size={30} />
            )}
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight">{headerTitle}</h1>
              <p className="-mt-0.5 truncate text-[11.5px]" style={{ color: "var(--muted)" }}>
                {tab === "admin"
                  ? "Owner control"
                  : `${presence.length} online${connected ? "" : " · reconnecting…"}`}
              </p>
            </div>
          </div>

          <button onClick={() => setProfileOpen(true)} className="press spring shrink-0">
            <Avatar user={me} size={38} />
          </button>
        </header>

        <main className="pt-[60px]">
          {tab === "global" ? (
            <div style={{ height: "calc(100dvh - 60px)" }}>
              {activeChannel ? (
                <ChatView key={activeChannel.id} channel={activeChannel} />
              ) : (
                <div className="flex h-full items-center justify-center text-[13px]" style={{ color: "var(--muted)" }}>
                  Loading channels…
                </div>
              )}
            </div>
          ) : null}
          {tab === "channels" ? <ChannelsView /> : null}
          {tab === "friends" ? <FriendsView /> : null}
          {tab === "admin" ? <AdminPanel /> : null}
        </main>

        {/* Floating frosted iOS tab bar */}
        <nav className="gravity-item fixed bottom-5 left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2 rounded-full border border-black/5 px-4 py-2 shadow-2xl backdrop-blur-2xl dark:border-white/10"
          style={{ background: "var(--tab)" }}>
          <div className="flex items-center justify-between">
            {visibleTabs.map((t) => {
              const on = tab === t.id;
              const TabIcon = t.Icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className="press spring flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5"
                  style={{ color: on ? "var(--accent)" : "var(--muted)" }}
                  aria-label={t.label}
                >
                  <span className="spring block leading-none" style={{ transform: on ? "scale(1.14)" : "scale(1)" }}>
                    <TabIcon size={21} />
                  </span>
                  <span className="text-[10.5px] font-semibold tracking-tight">{t.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Toasts */}
        <div className="pointer-events-none fixed inset-x-0 top-[66px] z-[90] flex flex-col items-center gap-2 px-4">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="glass-strong animate-pop max-w-sm rounded-full px-4 py-2 text-[13px] font-medium shadow-lg"
              style={{
                color: t.tone === "danger" ? "#ff453a" : t.tone === "success" ? "#30d158" : "var(--text)",
              }}
            >
              {t.text}
            </div>
          ))}
        </div>

        <ProfileSheet open={profileOpen} onClose={() => setProfileOpen(false)} />

        <EffectsLayer
          subscribe={subscribe}
          setRootClass={setRootClass}
          onTheme={setTheme}
          onSummon={(channelId, name) => {
            openChannel(channelId);
            void refreshChannels();
            toast(`Summoned to ${name}`, "info");
          }}
          toast={toast}
        />
      </div>
    </AppContext.Provider>
  );
}

export function OwnerName({ name }: { name: string }) {
  return <UserName name={name} role="owner" />;
}
