export type PublicUser = {
  id: number;
  name: string;
  bio: string;
  avatar: string | null;
  status: string;
  role: string;
  badges: string[];
  powers: string[];
  online: boolean;
  shadowbanned: boolean;
  banned: boolean;
  slowSeconds: number;
  ghost: boolean;
  glitchUntil: string | null;
  echoUntil: string | null;
};

export type Message = {
  id: number;
  channelId: number;
  userId: number;
  kind: string;
  body: string;
  mediaUrl: string | null;
  mediaMime: string | null;
  mediaName: string | null;
  durationMs: number | null;
  replyToId: number | null;
  reactions: Record<string, number[]>;
  meta: Record<string, unknown>;
  authorName: string;
  authorAvatar: string | null;
  authorRole: string;
  authorBadges: string[];
  unlockAt: string | null;
  locked: boolean;
  shadow: boolean;
  createdAt: string;
};

export type ChannelSummary = {
  id: number;
  name: string;
  kind: string;
  code: string | null;
  theme: string;
  locked: boolean;
  phantom: boolean;
  ownerId: number | null;
  memberCount: number;
  members: { id: number; name: string; avatar: string | null }[];
  joined: boolean;
  dmPeer?: { id: number; name: string; avatar: string | null; status: string; online: boolean } | null;
};

export type RealtimeEvent = { type: string; payload: Record<string, unknown> };

export const THEMES = [
  { id: "light", label: "Simple White", hint: "Apple iOS light" },
  { id: "hacker", label: "Hacker Type", hint: "Matrix terminal green" },
  { id: "synthwave", label: "Cyberpunk Synthwave", hint: "Neon violet grid" },
  { id: "obsidian", label: "Obsidian Midnight", hint: "True OLED black" },
  { id: "nordic", label: "Nordic Alpine Ice", hint: "Frosted slate blue" },
  { id: "latte", label: "Warm Sunset Latte", hint: "Cozy cream & cocoa" },
  { id: "royal", label: "Royal Purple Glass", hint: "Imperial violet gold" },
] as const;

export const STATUS_AURAS: Record<string, { label: string; color: string }> = {
  chilling: { label: "Chilling", color: "#30d158" },
  coding: { label: "Coding", color: "#ff375f" },
  music: { label: "Listening to Music", color: "#0a84ff" },
  gaming: { label: "Gaming", color: "#bf5af2" },
  away: { label: "Away", color: "#ff9f0a" },
  focus: { label: "Zen Focus", color: "#64d2ff" },
};
