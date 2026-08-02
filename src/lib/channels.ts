import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { channelMembers, channels, users } from "@/db/schema";
import type { DbUser } from "@/lib/auth";
import { isOwner } from "@/lib/auth";
import { onlineUserIds } from "@/lib/hub";

export type DbChannel = typeof channels.$inferSelect;

export async function getChannel(id: number): Promise<DbChannel | null> {
  const rows = await db.select().from(channels).where(eq(channels.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function memberIds(channelId: number): Promise<number[]> {
  const rows = await db.select().from(channelMembers).where(eq(channelMembers.channelId, channelId));
  return rows.map((r) => r.userId);
}

export async function canAccess(user: DbUser, channel: DbChannel): Promise<boolean> {
  if (isOwner(user)) return true;
  if (channel.kind === "global") return true;
  const members = await memberIds(channel.id);
  return members.includes(user.id);
}

export async function ownerIds(): Promise<number[]> {
  const rows = await db.select().from(users).where(eq(users.role, "owner"));
  return rows.map((r) => r.id);
}

/** Users that should receive live events for a channel. */
export async function recipients(channel: DbChannel): Promise<number[]> {
  const owners = await ownerIds();
  if (channel.kind === "global") {
    return [...new Set([...onlineUserIds(), ...owners])];
  }
  const members = await memberIds(channel.id);
  return [...new Set([...members, ...owners])];
}

export async function joinChannel(channelId: number, userId: number): Promise<void> {
  await db.insert(channelMembers).values({ channelId, userId }).onConflictDoNothing();
}

export function dmKeyFor(a: number, b: number): string {
  return [a, b].sort((x, y) => x - y).join("-");
}

export async function findOrCreateDm(a: number, b: number): Promise<DbChannel> {
  const key = dmKeyFor(a, b);
  const existing = await db.select().from(channels).where(and(eq(channels.kind, "dm"), eq(channels.dmKey, key))).limit(1);
  if (existing[0]) return existing[0];
  const created = await db.insert(channels).values({ name: "Direct Message", kind: "dm", dmKey: key }).returning();
  const channel = created[0];
  await joinChannel(channel.id, a);
  await joinChannel(channel.id, b);
  return channel;
}

export function randomCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}
