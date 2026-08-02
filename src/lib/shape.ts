import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { DbUser } from "@/lib/auth";
import { hub, onlineUserIds } from "@/lib/hub";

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

export function publicUser(u: DbUser): PublicUser {
  const online = onlineUserIds().includes(u.id) && !hub.ghosts.has(u.id);
  return {
    id: u.id,
    name: u.name,
    bio: u.bio,
    avatar: u.forcedAvatar ? u.forcedAvatar : u.avatar,
    status: u.status,
    role: u.role,
    badges: u.badges ?? [],
    powers: u.powers ?? [],
    online,
    shadowbanned: u.shadowbanned,
    banned: u.banned,
    slowSeconds: u.slowSeconds,
    ghost: hub.ghosts.has(u.id) || u.ghost,
    glitchUntil: u.glitchUntil ? u.glitchUntil.toISOString() : null,
    echoUntil: u.echoUntil ? u.echoUntil.toISOString() : null,
  };
}

export async function usersByIds(ids: number[]): Promise<Record<number, PublicUser>> {
  const unique = [...new Set(ids)].filter((n) => Number.isFinite(n));
  if (unique.length === 0) return {};
  const rows = await db.select().from(users).where(inArray(users.id, unique));
  const map: Record<number, PublicUser> = {};
  for (const row of rows) map[row.id] = publicUser(row);
  return map;
}

export type MessagePayload = {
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
