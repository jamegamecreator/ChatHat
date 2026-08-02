import { and, eq, inArray, ne, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { friends, users } from "@/db/schema";
import { currentUser, ensureBootstrap } from "@/lib/auth";
import { findOrCreateDm } from "@/lib/channels";
import { sendToUser } from "@/lib/hub";
import { publicUser } from "@/lib/shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureBootstrap();
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const rows = await db
    .select()
    .from(friends)
    .where(or(eq(friends.requesterId, user.id), eq(friends.addresseeId, user.id)));

  const ids = rows.map((r) => (r.requesterId === user.id ? r.addresseeId : r.requesterId));
  const people = ids.length ? await db.select().from(users).where(inArray(users.id, ids)) : [];
  const map = new Map(people.map((p) => [p.id, publicUser(p)]));

  const everyone = await db.select().from(users).where(ne(users.id, user.id));

  return NextResponse.json({
    friends: rows
      .filter((r) => r.status === "accepted")
      .map((r) => map.get(r.requesterId === user.id ? r.addresseeId : r.requesterId))
      .filter(Boolean),
    incoming: rows
      .filter((r) => r.status === "pending" && r.addresseeId === user.id)
      .map((r) => ({ id: r.id, user: map.get(r.requesterId) })),
    outgoing: rows
      .filter((r) => r.status === "pending" && r.requesterId === user.id)
      .map((r) => ({ id: r.id, user: map.get(r.addresseeId) })),
    directory: everyone.map(publicUser),
    innerCircle: user.innerCircle ?? [],
  });
}

export async function POST(req: Request) {
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as { name?: string; userId?: number };

  let targetId = body.userId;
  if (!targetId && body.name) {
    const rows = await db.select().from(users).where(eq(users.nameLower, body.name.trim().toLowerCase())).limit(1);
    if (!rows[0]) return NextResponse.json({ error: "No user with that name." }, { status: 404 });
    targetId = rows[0].id;
  }
  if (!targetId || targetId === user.id) return NextResponse.json({ error: "Invalid target." }, { status: 400 });

  const existing = await db
    .select()
    .from(friends)
    .where(
      or(
        and(eq(friends.requesterId, user.id), eq(friends.addresseeId, targetId)),
        and(eq(friends.requesterId, targetId), eq(friends.addresseeId, user.id)),
      ),
    )
    .limit(1);
  if (existing[0]) return NextResponse.json({ ok: true, already: true });

  await db.insert(friends).values({ requesterId: user.id, addresseeId: targetId, status: "pending" });
  sendToUser(targetId, "friend:request", { from: publicUser(user) });
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as { requestId?: number; accept?: boolean; dmWith?: number; innerCircle?: number[] };

  if (Array.isArray(body.innerCircle)) {
    await db.update(users).set({ innerCircle: body.innerCircle }).where(eq(users.id, user.id));
    return NextResponse.json({ ok: true });
  }

  if (body.dmWith) {
    const channel = await findOrCreateDm(user.id, body.dmWith);
    sendToUser(body.dmWith, "channels:refresh", {});
    return NextResponse.json({ channel });
  }

  if (body.requestId) {
    if (body.accept) {
      await db.update(friends).set({ status: "accepted" }).where(eq(friends.id, body.requestId));
    } else {
      await db.delete(friends).where(eq(friends.id, body.requestId));
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
