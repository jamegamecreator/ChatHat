"use client";

import { STATUS_AURAS } from "@/lib/client/types";

/**
 * ChatHat mark - a strict flat-top stovepipe top hat, drawn entirely in code.
 * No domes, no arcs on the crown: flat top line + tapered vertical walls.
 */
export function HatLogo({ size = 36, className = "" }: { size?: number; className?: string }) {
  const uid = `hat-${size}`;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="ChatHat logo"
    >
      <defs>
        <linearGradient id={`${uid}-crown`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b3b46" />
          <stop offset="55%" stopColor="#17171d" />
          <stop offset="100%" stopColor="#0a0a0d" />
        </linearGradient>
        <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#ff2fd0" />
        </linearGradient>
        <linearGradient id={`${uid}-brim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a2a33" />
          <stop offset="100%" stopColor="#08080b" />
        </linearGradient>
        <filter id={`${uid}-glow`} x="-60%" y="-60%" width="220%" height="220%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.4" floodColor="#22d3ee" floodOpacity="0.55" />
        </filter>
      </defs>

      {/* Sweeping curved brim */}
      <path
        d="M 12,60 Q 50,74 88,60 Q 50,67 12,60 Z"
        fill={`url(#${uid}-brim)`}
        filter={`url(#${uid}-glow)`}
      />
      {/* Flat stovepipe crown */}
      <path d="M 32,62 L 34,24 Q 34,21 37,21 L 63,21 Q 66,21 66,24 L 68,62 Z" fill={`url(#${uid}-crown)`} />
      {/* Glowing ribbon band at the crown base */}
      <path d="M 31,52 Q 50,55 69,52 L 68,60 Q 50,63 32,60 Z" fill={`url(#${uid}-band)`} />
      <path
        d="M 31,52 Q 50,55 69,52 L 68,60 Q 50,63 32,60 Z"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.28"
        strokeWidth="0.7"
      />
    </svg>
  );
}

export function CrownBadge({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-label="Verified owner" role="img">
      <defs>
        <linearGradient id="crown-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffd76e" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path
        d="M3 8.5l4.2 3L12 4l4.8 7.5 4.2-3-1.7 9.5H4.7L3 8.5z"
        fill="url(#crown-g)"
        stroke="#b45309"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="19.6" r="0.9" fill="#fff8e1" />
    </svg>
  );
}

export function UserName({
  name,
  role,
  className = "",
}: {
  name: string;
  role?: string;
  className?: string;
}) {
  const owner = role === "owner" || name.toLowerCase() === "jaber";
  if (!owner) return <span className={className}>{name}</span>;
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className="jaber-name">{name}</span>
      <CrownBadge />
    </span>
  );
}

export function Avatar({
  user,
  size = 40,
  showAura = true,
  ring = true,
}: {
  user: { name: string; avatar: string | null; status?: string; role?: string };
  size?: number;
  showAura?: boolean;
  ring?: boolean;
}) {
  const aura = STATUS_AURAS[user.status ?? "chilling"] ?? STATUS_AURAS.chilling;
  const isEmoji = user.avatar && !user.avatar.startsWith("/") && !user.avatar.startsWith("data:");
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${
        showAura ? "aura" : ""
      }`}
      style={
        {
          width: size,
          height: size,
          "--aura-color": aura.color,
          boxShadow: showAura ? undefined : "none",
          border: ring ? "1.5px solid var(--border)" : "none",
          background: `linear-gradient(140deg, ${aura.color}44, var(--card-solid))`,
        } as React.CSSProperties
      }
      title={`${user.name} · ${aura.label}`}
    >
      {user.avatar && !isEmoji ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
      ) : (
        <span style={{ fontSize: size * 0.5 }} className="font-semibold">
          {isEmoji ? user.avatar : user.name.slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  );
}
