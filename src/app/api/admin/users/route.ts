import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { channels, settings, users } from "@/db/schema";
import { currentUser, ensureBootstrap, isOwner } from "@/lib/auth";
import { hub, onlineUserIds } from "@/lib/hub";
import { publicUser } from "@/lib/shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureBootstrap();
  const user = await currentUser(req);
  if (!user || (!isOwner(user) && user.role !== "admin")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const rows = await db.select().from(users).orderBy(asc(users.id));
  const chans = await db.select().from(channels).orderBy(asc(channels.id));
  const kw = await db.select().from(settings).where(eq(settings.key, "praiseKeywords")).limit(1);
  const online = new Set(onlineUserIds());

  return NextResponse.json({
    users: rows.map((u) => ({ ...publicUser(u), online: online.has(u.id) })),
    channels: chans.map((c) => ({ id: c.id, name: c.name, kind: c.kind, locked: c.locked, phantom: c.phantom })),
    keywords: (kw[0]?.value?.words as string[]) ?? [],
    watching: [...hub.mindReader],
    ghost: hub.ghosts.has(user.id),
  });
}
