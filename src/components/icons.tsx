"use client";

import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number };

/** Base line-icon frame — SF Symbols style, 24px grid, currentColor. */
function S({ size = 20, strokeWidth = 1.7, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/* ---------------- navigation ---------------- */
export const GlobeIcon = (p: IconProps) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21C9.5 18.4 8.2 15.3 8.2 12S9.5 5.6 12 3Z" />
  </S>
);

export const HashIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M9.5 3.5 7.8 20.5M16.2 3.5 14.5 20.5M3.8 8.8h16.4M3 15.2h16.4" />
  </S>
);

export const PeopleIcon = (p: IconProps) => (
  <S {...p}>
    <circle cx="9" cy="8" r="3.4" />
    <path d="M2.8 20c.5-3.4 3.1-5.4 6.2-5.4s5.7 2 6.2 5.4" />
    <path d="M16.3 5.2a3.4 3.4 0 0 1 0 6.5" />
    <path d="M17.6 14.9c2.1.6 3.4 2.4 3.7 5.1" />
  </S>
);

export const CrownIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M3 8.6 7.2 11.7 12 4.6l4.8 7.1L21 8.6l-1.7 9.6H4.7L3 8.6Z" />
    <path d="M4.7 18.2h14.6" />
  </S>
);

export const ChevronLeftIcon = (p: IconProps) => (
  <S {...p} strokeWidth={p.strokeWidth ?? 2.2}>
    <path d="M15 4.5 7.5 12l7.5 7.5" />
  </S>
);

/* ---------------- composer ---------------- */
export const PlusIcon = (p: IconProps) => (
  <S {...p} strokeWidth={p.strokeWidth ?? 2}>
    <path d="M12 5v14M5 12h14" />
  </S>
);

export const ArrowUpIcon = (p: IconProps) => (
  <S {...p} strokeWidth={p.strokeWidth ?? 2.2}>
    <path d="M12 19V5.5M5.8 11.7 12 5.5l6.2 6.2" />
  </S>
);

export const MicIcon = (p: IconProps) => (
  <S {...p}>
    <rect x="9" y="2.6" width="6" height="11" rx="3" />
    <path d="M5.5 11.4a6.5 6.5 0 0 0 13 0" />
    <path d="M12 17.9V21.4M8.8 21.4h6.4" />
  </S>
);

export const RecordIcon = ({ size = 18, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}>
    <circle cx="12" cy="12" r="7" fill="currentColor" />
  </svg>
);

export const PlayIcon = ({ size = 18, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}>
    <path d="M8 5.4v13.2a.9.9 0 0 0 1.38.76l10.1-6.6a.9.9 0 0 0 0-1.52L9.38 4.64A.9.9 0 0 0 8 5.4Z" fill="currentColor" />
  </svg>
);

export const PauseIcon = ({ size = 18, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}>
    <rect x="6.5" y="4.5" width="4" height="15" rx="1.6" fill="currentColor" />
    <rect x="13.5" y="4.5" width="4" height="15" rx="1.6" fill="currentColor" />
  </svg>
);

export const PaperclipIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M18.4 11.3 12 17.7a4.3 4.3 0 1 1-6.1-6.1l7-7a2.9 2.9 0 0 1 4.1 4.1l-7 7a1.4 1.4 0 0 1-2-2l6.4-6.4" />
  </S>
);

export const ChartIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M4 20h16" />
    <rect x="5.4" y="11" width="3.6" height="6" rx="1.2" />
    <rect x="10.2" y="6.6" width="3.6" height="10.4" rx="1.2" />
    <rect x="15" y="9" width="3.6" height="8" rx="1.2" />
  </S>
);

export const VaultIcon = (p: IconProps) => (
  <S {...p}>
    <rect x="3.2" y="4.4" width="17.6" height="15.2" rx="3.2" />
    <circle cx="12" cy="12" r="3.9" />
    <path d="M12 8.1V6.4M12 17.6v-1.7M15.9 12h1.7M6.4 12h1.7" />
  </S>
);

export const PaletteIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M12 3.2a8.8 8.8 0 0 0 0 17.6c1.3 0 2-.8 2-1.8 0-.6-.3-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8h1.6c2.2 0 3.9-1.8 3.9-4 0-4.1-3.7-7.3-8.2-7.3Z" />
    <circle cx="7.6" cy="11.4" r="1.05" fill="currentColor" stroke="none" />
    <circle cx="10.2" cy="7.6" r="1.05" fill="currentColor" stroke="none" />
    <circle cx="15" cy="8" r="1.05" fill="currentColor" stroke="none" />
  </S>
);

export const PencilIcon = (p: IconProps) => (
  <S {...p}>
    <path d="m4 20 1-4.2L15.6 5.2a2.1 2.1 0 0 1 3 3L8.2 19l-4.2 1Z" />
    <path d="m14.2 6.6 3.2 3.2" />
  </S>
);

export const CodeIcon = (p: IconProps) => (
  <S {...p}>
    <path d="m8.4 8-4.4 4 4.4 4M15.6 8l4.4 4-4.4 4M13.6 5.2 10.4 18.8" />
  </S>
);

/* ---------------- message actions ---------------- */
export const ReplyIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M9 5.5 3.6 10.9 9 16.3" />
    <path d="M3.6 10.9h8.9a7 7 0 0 1 7 7v.6" />
  </S>
);

export const ForwardIcon = (p: IconProps) => (
  <S {...p}>
    <path d="m15 5.5 5.4 5.4L15 16.3" />
    <path d="M20.4 10.9h-8.9a7 7 0 0 0-7 7v.6" />
  </S>
);

export const TrashIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M4.6 6.6h14.8M9.4 6.6V4.9a1.3 1.3 0 0 1 1.3-1.3h2.6a1.3 1.3 0 0 1 1.3 1.3v1.7" />
    <path d="M6.6 6.6 7.5 19a1.6 1.6 0 0 0 1.6 1.5h5.8A1.6 1.6 0 0 0 16.5 19l.9-12.4" />
  </S>
);

export const PuppetIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M5 3.2v5.4M12 3.2v3.4M19 3.2v5.4" />
    <rect x="3.2" y="8.6" width="17.6" height="12.2" rx="3.2" />
    <path d="M8.6 13.4h.02M15.4 13.4h.02" strokeWidth={2.4} />
    <path d="M9.2 17.2c1.7 1.1 3.9 1.1 5.6 0" />
  </S>
);

export const BrainIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M12 5.2a3 3 0 0 0-5.6-.6A2.9 2.9 0 0 0 3.6 9a3 3 0 0 0 .7 4.6A3 3 0 0 0 7 19a3 3 0 0 0 5 .6Z" />
    <path d="M12 5.2a3 3 0 0 1 5.6-.6A2.9 2.9 0 0 1 20.4 9a3 3 0 0 1-.7 4.6A3 3 0 0 1 17 19a3 3 0 0 1-5 .6Z" />
  </S>
);

/* ---------------- reactions (coded, no emoji) ---------------- */
export const ReactionHeart = ({ size = 17, ...r }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...r}>
    <path
      d="M12 20.4 4.6 13.3a4.6 4.6 0 0 1 6.5-6.5l.9.9.9-.9a4.6 4.6 0 1 1 6.5 6.5Z"
      fill="#ff375f"
    />
  </svg>
);

export const ReactionLike = ({ size = 17, ...r }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...r}>
    <path d="M7.4 10.2 11 3.4a2 2 0 0 1 2.9 2.5L12.8 9.4h4.9a2.4 2.4 0 0 1 2.3 3l-1.6 6a2.4 2.4 0 0 1-2.3 1.8H7.4Z" fill="#0a84ff" />
    <rect x="2.8" y="10.2" width="3.9" height="10" rx="1.4" fill="#4aa8ff" />
  </svg>
);

export const ReactionHaha = ({ size = 17, ...r }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...r}>
    <circle cx="12" cy="12" r="9.4" fill="#ffd60a" />
    <path d="M4.6 12.6h14.8a7.4 7.4 0 0 1-14.8 0Z" fill="#7a3b00" />
    <path d="M6.6 15.4h10.8a7.4 7.4 0 0 1-10.8 0Z" fill="#ff6b81" />
    <path d="M6.6 8.3c.9-1.1 2.4-1.1 3.3 0M14.1 8.3c.9-1.1 2.4-1.1 3.3 0" stroke="#7a3b00" strokeWidth="1.7" strokeLinecap="round" fill="none" />
  </svg>
);

export const ReactionFire = ({ size = 17, ...r }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...r}>
    <path d="M12.6 2.4c3 3.3 5.9 5.6 5.9 10.1a6.5 6.5 0 1 1-13 0c0-2.6 1.3-4.4 2.8-6.2.3 1.4.9 2.4 1.9 2.8.5-2.9 1-4.9 2.4-6.7Z" fill="#ff9f0a" />
    <path d="M12.2 12c1.6 1.7 2.7 2.8 2.7 4.6a3 3 0 1 1-6 0c0-1.4 1-2.6 2-3.7.2.7.5 1.2 1 1.4.1-1 .1-1.6.3-2.3Z" fill="#ffe27a" />
  </svg>
);

export const ReactionWow = ({ size = 17, ...r }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...r}>
    <circle cx="12" cy="12" r="9.4" fill="#ffd60a" />
    <ellipse cx="12" cy="15.6" rx="2.7" ry="3.4" fill="#7a3b00" />
    <ellipse cx="8.4" cy="9" rx="1.35" ry="1.7" fill="#7a3b00" />
    <ellipse cx="15.6" cy="9" rx="1.35" ry="1.7" fill="#7a3b00" />
  </svg>
);

export const ReactionHat = ({ size = 17, ...r }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" {...r}>
    <path d="M 12,60 Q 50,74 88,60 Q 50,67 12,60 Z" fill="#17171d" />
    <path d="M 32,62 L 34,24 Q 34,21 37,21 L 63,21 Q 66,21 66,24 L 68,62 Z" fill="#23232b" />
    <path d="M 31,52 Q 50,55 69,52 L 68,60 Q 50,63 32,60 Z" fill="#22d3ee" />
  </svg>
);

export const REACTIONS = [
  { id: "heart", Icon: ReactionHeart, label: "Love" },
  { id: "like", Icon: ReactionLike, label: "Like" },
  { id: "haha", Icon: ReactionHaha, label: "Haha" },
  { id: "fire", Icon: ReactionFire, label: "Fire" },
  { id: "wow", Icon: ReactionWow, label: "Wow" },
  { id: "hat", Icon: ReactionHat, label: "Hat tip" },
] as const;

export function ReactionGlyph({ id, size = 15 }: { id: string; size?: number }) {
  const found = REACTIONS.find((r) => r.id === id);
  if (!found) return <span className="inline-block h-2 w-2 rounded-full bg-current align-middle" />;
  const Cmp = found.Icon;
  return <Cmp size={size} />;
}

/* ---------------- state / status ---------------- */
export const LockIcon = (p: IconProps) => (
  <S {...p}>
    <rect x="4.6" y="10.4" width="14.8" height="10" rx="3" />
    <path d="M8 10.4V7.8a4 4 0 0 1 8 0v2.6" />
  </S>
);

export const UnlockIcon = (p: IconProps) => (
  <S {...p}>
    <rect x="4.6" y="10.4" width="14.8" height="10" rx="3" />
    <path d="M8 10.4V7.8a4 4 0 0 1 7.6-1.7" />
  </S>
);

export const GhostIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M4.6 20.4V10a7.4 7.4 0 0 1 14.8 0v10.4l-2.5-1.8-2.4 1.8-2.5-1.8-2.5 1.8-2.4-1.8Z" />
    <path d="M9.4 9.8h.02M14.6 9.8h.02" strokeWidth={2.4} />
  </S>
);

export const EyeIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12Z" />
    <circle cx="12" cy="12" r="3" />
  </S>
);

export const EyeOffIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M9.6 6.2A8.8 8.8 0 0 1 12 5.8c6 0 9.4 6.2 9.4 6.2a17 17 0 0 1-3 3.8M6 7.6A16.6 16.6 0 0 0 2.6 12S6 18.2 12 18.2c1.3 0 2.4-.3 3.4-.7" />
    <path d="M4 4l16 16" />
  </S>
);

export const CheckIcon = (p: IconProps) => (
  <S {...p} strokeWidth={p.strokeWidth ?? 2.4}>
    <path d="m5 12.8 4.4 4.4L19 6.6" />
  </S>
);

export const CheckSquareIcon = ({ on, size = 20 }: { on: boolean; size?: number }) =>
  on ? (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="6" fill="currentColor" />
      <path d="m7.6 12.4 3 3 5.8-6.4" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <S size={size}>
      <rect x="3" y="3" width="18" height="18" rx="6" />
    </S>
  );

export const StarIcon = ({ filled, size = 18 }: { filled?: boolean; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m12 3.6 2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 17.13l-5.3 2.79 1.01-5.9-4.29-4.18 5.93-.86Z" />
  </svg>
);

export const StatusDot = ({ tone = "muted", size = 8 }: { tone?: "online" | "offline" | "warn" | "danger" | "muted"; size?: number }) => {
  const colors: Record<string, string> = {
    online: "#30d158",
    offline: "#8e8e93",
    warn: "#ff9f0a",
    danger: "#ff453a",
    muted: "var(--muted)",
  };
  return (
    <span
      className="inline-block shrink-0 rounded-full align-middle"
      style={{ width: size, height: size, background: colors[tone] }}
    />
  );
};

/* ---------------- ambient / status auras ---------------- */
export const LeafIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M20 4c0 8.4-4.2 13-11 13H5.4C5.4 9.6 10.6 4 20 4Z" />
    <path d="M4 20c1.6-4.4 4.6-7.5 8.6-9.4" />
  </S>
);

export const LaptopIcon = (p: IconProps) => (
  <S {...p}>
    <rect x="4.4" y="5" width="15.2" height="10.4" rx="2.2" />
    <path d="M2.6 18.8h18.8" />
  </S>
);

export const HeadphonesIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M4.4 15.2v-2.8a7.6 7.6 0 0 1 15.2 0v2.8" />
    <rect x="2.8" y="14" width="4.2" height="6.2" rx="2.1" />
    <rect x="17" y="14" width="4.2" height="6.2" rx="2.1" />
  </S>
);

export const GamepadIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M7.6 8.4h8.8a5 5 0 0 1 4.9 4l.5 3.4a2.5 2.5 0 0 1-4.5 1.8l-1.4-1.9H8.1l-1.4 1.9a2.5 2.5 0 0 1-4.5-1.8l.5-3.4a5 5 0 0 1 4.9-4Z" />
    <path d="M7 11.4v2.6M5.7 12.7h2.6M15.6 11.9h.02M17.8 13.6h.02" strokeWidth={2.2} />
  </S>
);

export const MoonIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M20.4 14.6A8.8 8.8 0 0 1 9.4 3.6a8.8 8.8 0 1 0 11 11Z" />
  </S>
);

export const LotusIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M12 4.4c2 1.9 3 4 3 6.4s-1 4.5-3 6.4c-2-1.9-3-4-3-6.4s1-4.5 3-6.4Z" />
    <path d="M9.2 17.2C6.5 17 4.3 15.6 2.8 13a7 7 0 0 1 6 .8M14.8 17.2c2.7-.2 4.9-1.6 6.4-4.2a7 7 0 0 0-6 .8" />
    <path d="M3.4 17.6c2.4 1.9 5.2 2.8 8.6 2.8s6.2-.9 8.6-2.8" />
  </S>
);

export const SnowflakeIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M12 2.6v18.8M4 7.3l16 9.4M20 7.3 4 16.7" />
    <path d="M12 6.2 9.6 4.2M12 6.2l2.4-2M12 17.8l-2.4 2M12 17.8l2.4 2" />
  </S>
);

export const CloudRainIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M7.2 15.4a4 4 0 0 1 .5-8 5.4 5.4 0 0 1 10.2 1.4 3.4 3.4 0 0 1-.5 6.6" />
    <path d="M8.6 18v2.2M12 18.4v2.6M15.4 18v2.2" />
  </S>
);

export const MusicNoteIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M9 18V6.2l10-2v11.4" />
    <circle cx="6.4" cy="18" r="2.6" />
    <circle cx="16.4" cy="15.6" r="2.6" />
  </S>
);

export const WaveIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M2.6 12h2.6l2-6 3 14 3-11 2.4 6.2 1.8-3.2h4" />
  </S>
);

/* ---------------- owner powers ---------------- */
export const RadiationIcon = (p: IconProps) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="2.2" />
    <path d="M12 9.8V3.4M10.1 13.1 4.6 16.4M13.9 13.1l5.5 3.3" />
  </S>
);

export const SlowIcon = (p: IconProps) => (
  <S {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 6.8V12l3.4 2" />
  </S>
);

export const FlipIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M12 3.4v17.2" />
    <path d="M8.4 6.6 4.6 10.4h5.2a2 2 0 0 0 0-4H8.4Z" />
    <path d="M15.6 17.4l3.8-3.8h-5.2a2 2 0 0 0 0 4h1.4Z" />
  </S>
);

export const SpiralIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M12 12a2.4 2.4 0 1 1 2.4 2.4A4.6 4.6 0 0 1 9.8 9.8 7 7 0 0 1 16.8 2.8 9.4 9.4 0 0 1 21.2 12 9.2 9.2 0 0 1 12 21.2" />
  </S>
);

export const RewindIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M11.4 7.2 5.6 12l5.8 4.8V7.2Z" />
    <path d="M19 7.2 13.2 12 19 16.8V7.2Z" />
  </S>
);

export const HammerIcon = (p: IconProps) => (
  <S {...p}>
    <path d="m13.4 8.2-8.2 8.2a2 2 0 0 0 2.8 2.8l8.2-8.2" />
    <path d="m11.6 4.4 2.4-1.2 6.8 6.8-1.2 2.4-3-1.2-4-4Z" />
  </S>
);

export const MaskIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M3.4 8c2.9-1.1 5.8-1.6 8.6-1.6S17.7 6.9 20.6 8c0 6.6-3.5 10.6-8.6 10.6S3.4 14.6 3.4 8Z" />
    <path d="M8.4 11.2h.02M15.6 11.2h.02" strokeWidth={2.4} />
    <path d="M9.6 15c1.5 1 3.3 1 4.8 0" />
    <path d="M12 6.4V3.2" />
  </S>
);

export const WarnIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M12 3.8 21 19.4H3L12 3.8Z" />
    <path d="M12 9.6v4.2M12 16.8h.02" strokeWidth={2.2} />
  </S>
);

export const BoltIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M13.4 2.6 4.6 13.6h6L10 21.4l9-11h-6l.4-7.8Z" />
  </S>
);

export const TrophyIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M7 4.4h10v4.4a5 5 0 0 1-10 0V4.4Z" />
    <path d="M7 6.2H4.4a3 3 0 0 0 3 3M17 6.2h2.6a3 3 0 0 1-3 3" />
    <path d="M12 13.8v3.4M8.6 20.2h6.8" />
  </S>
);

export const BroadcastIcon = (p: IconProps) => (
  <S {...p}>
    <circle cx="12" cy="12" r="2.4" />
    <path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 16.2a6 6 0 0 0 0-8.4" />
    <path d="M4.8 4.8a10.2 10.2 0 0 0 0 14.4M19.2 19.2a10.2 10.2 0 0 0 0-14.4" />
  </S>
);

export const ChatBubbleIcon = (p: IconProps) => (
  <S {...p}>
    <path d="M20.4 11.6c0 4.1-3.8 7.4-8.4 7.4a9.7 9.7 0 0 1-2.6-.35L4.6 20.4l1.3-3.6a7 7 0 0 1-2.3-5.2C3.6 7.5 7.4 4.2 12 4.2s8.4 3.3 8.4 7.4Z" />
  </S>
);

/* ---------------- theme swatch ---------------- */
const THEME_SWATCH: Record<string, [string, string]> = {
  light: ["#ffffff", "#e5e5ea"],
  hacker: ["#39ff14", "#04100a"],
  synthwave: ["#ff2fd0", "#22d3ee"],
  obsidian: ["#000000", "#22d3ee"],
  nordic: ["#dfeaf4", "#4fb3b8"],
  latte: ["#f6e7d3", "#c2703f"],
  royal: ["#8b5cf6", "#fbbf24"],
};

export function ThemeSwatch({ theme, size = 18 }: { theme: string; size?: number }) {
  const [a, b] = THEME_SWATCH[theme] ?? ["#888", "#ccc"];
  return (
    <span
      className="inline-block shrink-0 rounded-full align-middle"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${a} 0 50%, ${b} 50% 100%)`,
        border: "1px solid var(--border)",
      }}
    />
  );
}

/* ---------------- status aura icon resolver ---------------- */
const STATUS_ICONS: Record<string, (p: IconProps) => React.JSX.Element> = {
  chilling: LeafIcon,
  coding: LaptopIcon,
  music: HeadphonesIcon,
  gaming: GamepadIcon,
  away: MoonIcon,
  focus: LotusIcon,
};

export function StatusIcon({ status, size = 16 }: { status: string; size?: number }) {
  const Cmp = STATUS_ICONS[status] ?? LeafIcon;
  return <Cmp size={size} />;
}
