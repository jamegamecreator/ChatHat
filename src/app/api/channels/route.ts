import { and, eq, inArray, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { channelMembers, channels, users } from "@/db/schema";
import { currentUser, ensureBootstrap, isOwner } from "@/lib/auth";
import { joinChannel, randomCode } from "@/lib/channels";
import { onlineUserIds } from "@/lib/hub";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

export async function GET(req: Request) {
  await ensureBootstrap();
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const owner = isOwner(user);

  const all = await db.select().from(channels);
  const memberships = await db.select().from(channelMembers);
  const myChannelIds = new Set(memberships.filter((m) => m.userId === user.id).map((m) => m.channelId));
  const userIds = [...new Set(memberships.map((m) => m.userId))];
  const userRows = userIds.length ? await db.select().from(users).where(inArray(users.id, userIds)) : [];
  const userMap = new Map(userRows.map((u) => [u.id, u]));
  const online = new Set(onlineUserIds());

  const list: ChannelSummary[] = [];
  for (const ch of all) {
    if (ch.phantom && !owner && !myChannelIds.has(ch.id)) continue;
    const mem = memberships.filter((m) => m.channelId === ch.id);
    const members = mem
      .map((m) => userMap.get(m.userId))
      .filter((u): u is typeof users.$inferSelect => Boolean(u))
      .map((u) => ({ id: u.id, name: u.name, avatar: u.forcedAvatar ?? u.avatar }));

    let dmPeer: ChannelSummary["dmPeer"] = null;
    if (ch.kind === "dm") {
      if (!myChannelIds.has(ch.id) && !owner) continue;
      const peerId = mem.map((m) => m.userId).find((id) => id !== user.id);
      const peer = peerId ? userMap.get(peerId) : undefined;
      if (peer) {
        dmPeer = {
          id: peer.id,
          name: peer.name,
          avatar: peer.forcedAvatar ?? peer.avatar,
          status: peer.status,
          online: online.has(peer.id),
        };
      }
    }

    list.push({
      id: ch.id,
      name: ch.name,
      kind: ch.kind,
      code: ch.code,
      theme: ch.theme,
      locked: ch.locked,
      phantom: ch.phantom,
      ownerId: ch.ownerId,
      memberCount: mem.length,
      members,
      joined: ch.kind === "global" ? true : myChannelIds.has(ch.id),
      dmPeer,
    });
  }

  return NextResponse.json({ channels: list });
}

export async function POST(req: Request) {
  await ensureBootstrap();
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as { name?: string; phantom?: boolean; theme?: string };
  const name = (body.name ?? "").trim().slice(0, 30);
  if (name.length < 2) return NextResponse.json({ error: "Channel name too short." }, { status: 400 });

  const created = await db
    .insert(channels)
    .values({
      name,
      kind: "channel",
      code: randomCode(),
      ownerId: user.id,
      phantom: Boolean(body.phantom) && isOwner(user),
      theme: body.theme ?? "none",
    })
    .returning();

  await joinChannel(created[0].id, user.id);
  return NextResponse.json({ channel: created[0] });
}

export async function PATCH(req: Request) {
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as { channelId?: number; theme?: string; join?: string; leave?: number };

  if (body.join) {
    const code = body.join.trim().toUpperCase();
    const rows = await db
      .select()
      .from(channels)
      .where(or(eq(channels.code, code), eq(channels.name, body.join.trim())))
      .limit(1);
    if (!rows[0]) return NextResponse.json({ error: "No channel with that code." }, { status: 404 });
    await joinChannel(rows[0].id, user.id);
    return NextResponse.json({ channel: rows[0] });
  }

  if (body.leave) {
    await db
      .delete(channelMembers)
      .where(and(eq(channelMembers.channelId, body.leave), eq(channelMembers.userId, user.id)));
    return NextResponse.json({ ok: true });
  }

  if (body.channelId && body.theme) {
    const rows = await db.select().from(channels).where(eq(channels.id, body.channelId)).limit(1);
    if (!rows[0]) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (rows[0].ownerId !== user.id && !isOwner(user)) {
      return NextResponse.json({ error: "Only the channel owner can restyle it." }, { status: 403 });
    }
    await db.update(channels).set({ theme: body.theme }).where(eq(channels.id, body.channelId));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
