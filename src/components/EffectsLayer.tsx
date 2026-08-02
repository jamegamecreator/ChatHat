"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BroadcastIcon, MicIcon, RadiationIcon, SnowflakeIcon } from "@/components/icons";
import { HatLogo } from "@/components/Logo";
import type { RealtimeEvent } from "@/lib/client/types";

type Props = {
  subscribe: (fn: (ev: RealtimeEvent) => void) => () => void;
  setRootClass: (cls: string) => void;
  onTheme: (theme: string) => void;
  onSummon: (channelId: number, name: string) => void;
  toast: (text: string, tone?: string) => void;
};

function ring() {
  try {
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 5200;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 2.5);
    setTimeout(() => void ctx.close(), 2800);
  } catch {
    /* noop */
  }
}

export default function EffectsLayer({ subscribe, setRootClass, onTheme, onSummon, toast }: Props) {
  const [omnicast, setOmnicast] = useState<{ text: string; from: string } | null>(null);
  const [nuke, setNuke] = useState<string | null>(null);
  const [flash, setFlash] = useState(0);
  const [confetti, setConfetti] = useState(0);
  const [frostUntil, setFrostUntil] = useState(0);
  const [spotlight, setSpotlight] = useState(false);
  const [cursor, setCursor] = useState({ x: 0.5, y: 0.5 });
  const [voiceActive, setVoiceActive] = useState(false);
  const audioQueue = useRef<string[]>([]);
  const playing = useRef(false);

  const playNext = useCallback(() => {
    if (playing.current) return;
    const next = audioQueue.current.shift();
    if (!next) {
      setVoiceActive(false);
      return;
    }
    playing.current = true;
    setVoiceActive(true);
    const audio = new Audio(next);
    audio.volume = 1;
    const done = () => {
      playing.current = false;
      playNext();
    };
    audio.onended = done;
    audio.onerror = done;
    void audio.play().catch(done);
  }, []);

  useEffect(() => {
    const unsub = subscribe((ev) => {
      const p = ev.payload as Record<string, unknown>;
      switch (ev.type) {
        case "fx:omnicast": {
          setOmnicast({ text: String(p.text ?? ""), from: String(p.from ?? "Jaber") });
          setTimeout(() => setOmnicast(null), 5000);
          break;
        }
        case "fx:nuke": {
          setNuke(String(p.text ?? "PRIORITY MESSAGE"));
          setRootClass("fx-shake");
          setTimeout(() => setRootClass(""), 1600);
          setTimeout(() => setNuke(null), 5200);
          break;
        }
        case "fx:flash": {
          setFlash((n) => n + 1);
          ring();
          break;
        }
        case "fx:confetti":
          setConfetti((n) => n + 1);
          break;
        case "fx:chaos": {
          const mode = String(p.mode ?? "flip");
          const secs = Number(p.seconds ?? 8);
          setRootClass(mode === "spin" ? "fx-spin" : "fx-flip");
          setTimeout(() => setRootClass(""), secs * 1000);
          break;
        }
        case "fx:frost": {
          const secs = Number(p.seconds ?? 8);
          const el = document.activeElement;
          if (el instanceof HTMLElement) el.blur();
          setFrostUntil(Date.now() + secs * 1000);
          setTimeout(() => setFrostUntil(0), secs * 1000);
          break;
        }
        case "fx:gravity": {
          setRootClass("fx-gravity");
          setTimeout(() => setRootClass(""), Number(p.seconds ?? 8) * 1000);
          break;
        }
        case "fx:spotlight": {
          setSpotlight(true);
          setTimeout(() => setSpotlight(false), Number(p.seconds ?? 10) * 1000);
          break;
        }
        case "fx:dust": {
          setRootClass("fx-dust");
          break;
        }
        case "fx:theme":
          onTheme(String(p.theme ?? "obsidian"));
          toast("Jaber reskinned your world.", "info");
          break;
        case "fx:summon":
          onSummon(Number(p.channelId), String(p.name ?? "channel"));
          break;
        case "fx:voice": {
          audioQueue.current.push(String(p.audio));
          playNext();
          break;
        }
        case "fx:toast":
          toast(String(p.text ?? ""), String(p.tone ?? "info"));
          break;
        default:
          break;
      }
    });
    return unsub;
  }, [subscribe, setRootClass, onTheme, onSummon, toast, playNext]);

  useEffect(() => {
    if (!spotlight) return;
    const onMove = (e: MouseEvent) =>
      setCursor({ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [spotlight]);

  // Frost Lock also freezes the keyboard, not just the pointer.
  useEffect(() => {
    if (frostUntil <= Date.now()) return;
    const block = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", block, true);
    const tick = setInterval(() => setFrostUntil((v) => (v > Date.now() ? v : 0)), 500);
    return () => {
      window.removeEventListener("keydown", block, true);
      clearInterval(tick);
    };
  }, [frostUntil]);

  const confettiPieces = useMemo(() => {
    if (!confetti) return [];
    return Array.from({ length: 70 }, (_, i) => ({
      id: `${confetti}-${i}`,
      left: Math.random() * 100,
      delay: Math.random() * 1.4,
      dur: 2.6 + Math.random() * 2.4,
      size: 14 + Math.random() * 22,
      hat: Math.random() > 0.45,
      hue: Math.floor(Math.random() * 360),
    }));
  }, [confetti]);

  useEffect(() => {
    if (!confetti) return;
    const t = setTimeout(() => setConfetti(0), 6000);
    return () => clearTimeout(t);
  }, [confetti]);

  const frozen = frostUntil > Date.now();

  return (
    <>
      {omnicast ? (
        <div className="fixed inset-0 z-[150] flex animate-fade items-center justify-center bg-black/80 p-6 backdrop-blur-md">
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "linear-gradient(rgba(34,211,238,.25) 1px, transparent 1px), linear-gradient(90deg, rgba(255,47,208,.2) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />
          <div className="animate-pop relative w-full max-w-xl rounded-[28px] border border-cyan-400/40 bg-black/70 p-8 text-center shadow-[0_0_80px_rgba(34,211,238,.35)]">
            <div className="flex items-center justify-center gap-2 text-[13px] font-black uppercase tracking-[0.3em] text-cyan-300">
              <BroadcastIcon size={16} />
              MESSAGE BY {omnicast.from.toUpperCase()}
            </div>
            <div className="mt-4 text-3xl font-black leading-tight text-white sm:text-4xl">{omnicast.text}</div>
            <div className="mt-6 text-[11px] uppercase tracking-[0.3em] text-fuchsia-400">system override · 5s</div>
          </div>
        </div>
      ) : null}

      {nuke ? (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-[160] flex justify-center p-4">
          <div className="animate-pop rounded-[22px] border border-red-500/50 bg-red-600/95 px-6 py-4 text-center text-white shadow-2xl">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-black uppercase tracking-[0.25em]">
              <RadiationIcon size={13} /> Priority Broadcast
            </div>
            <div className="mt-1 text-lg font-bold">{nuke}</div>
          </div>
        </div>
      ) : null}

      {flash ? (
        <div key={flash} className="fx-flashbang pointer-events-none fixed inset-0 z-[170] bg-white">
          <svg viewBox="0 0 100 100" className="h-full w-full opacity-90">
            <defs>
              <radialGradient id="burst">
                <stop offset="0%" stopColor="#fff" />
                <stop offset="70%" stopColor="#ffffffcc" />
                <stop offset="100%" stopColor="#ffffff00" />
              </radialGradient>
            </defs>
            <circle cx="50" cy="50" r="50" fill="url(#burst)" />
          </svg>
        </div>
      ) : null}

      {frozen ? (
        <div className="fixed inset-0 z-[165] flex items-center justify-center backdrop-blur-xl">
          <div className="absolute inset-0 bg-sky-100/40 dark:bg-sky-300/10" />
          <div className="animate-pop relative rounded-[24px] border border-white/40 bg-white/50 px-6 py-4 text-center backdrop-blur-2xl">
            <div className="flex justify-center text-sky-600">
              <SnowflakeIcon size={30} />
            </div>
            <div className="mt-1 text-[15px] font-bold text-slate-800">Frost Lock engaged by Jaber</div>
            <div className="text-[12px] text-slate-600">
              {Math.max(0, Math.ceil((frostUntil - Date.now()) / 1000))}s remaining
            </div>
          </div>
        </div>
      ) : null}

      {spotlight ? (
        <div
          className="pointer-events-none fixed inset-0 z-[155]"
          style={{
            background: `radial-gradient(circle 130px at ${cursor.x * 100}% ${cursor.y * 100}%, transparent 0%, rgba(0,0,0,.97) 100%)`,
          }}
        />
      ) : null}

      {confettiPieces.length > 0 ? (
        <div className="pointer-events-none fixed inset-0 z-[140] overflow-hidden">
          {confettiPieces.map((p) => (
            <span
              key={p.id}
              className="confetti-piece absolute top-0 flex select-none items-center justify-center"
              style={{
                left: `${p.left}%`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.dur}s`,
                width: p.hat ? p.size : p.size / 2.4,
                height: p.hat ? p.size : p.size / 2.4,
                borderRadius: p.hat ? undefined : 99,
                background: p.hat ? undefined : `hsl(${p.hue} 95% 60%)`,
                boxShadow: p.hat ? undefined : `0 0 12px hsl(${p.hue} 95% 60%)`,
                filter: p.hat ? `drop-shadow(0 0 8px hsl(${p.hue} 95% 62%))` : undefined,
              }}
            >
              {p.hat ? <HatLogo size={p.size} /> : null}
            </span>
          ))}
        </div>
      ) : null}

      {voiceActive ? (
        <div className="pointer-events-none fixed left-1/2 top-4 z-[150] -translate-x-1/2">
          <div className="animate-pop flex items-center gap-2 rounded-full border border-red-400/40 bg-red-500/90 px-4 py-2 text-[13px] font-bold text-white shadow-lg">
            <MicIcon size={14} />
            Voice of God — Jaber is speaking
            <span className="inline-block h-2 w-2 animate-ping rounded-full bg-white" />
          </div>
        </div>
      ) : null}
    </>
  );
}
