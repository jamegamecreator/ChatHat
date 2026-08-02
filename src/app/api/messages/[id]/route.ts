import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { currentUser, ensureBootstrap, isOwner } from "@/lib/auth";
import { getChannel, recipients } from "@/lib/channels";
import { sendToUsers } from "@/lib/hub";
import { shapeMessages } from "@/lib/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureBootstrap();
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const messageId = Number(id);
  const rows = await db.select().from(messages).where(eq(messages.id, messageId)).limit(1);
  const row = rows[0];
  if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });

  const body = (await req.json()) as { op?: string; emoji?: string; option?: number; body?: string };
  const owner = isOwner(user);

  if (body.op === "react" && body.emoji) {
    const reactions: Record<string, number[]> = { ...(row.reactions ?? {}) };
    const list = new Set(reactions[body.emoji] ?? []);
    if (list.has(user.id)) list.delete(user.id);
    else list.add(user.id);
    if (list.size === 0) delete reactions[body.emoji];
    else reactions[body.emoji] = [...list];
    await db.update(messages).set({ reactions }).where(eq(messages.id, messageId));
    row.reactions = reactions;
  } else if (body.op === "vote" && typeof body.option === "number") {
    const meta = { ...(row.meta ?? {}) } as Record<string, unknown>;
    const votes = { ...((meta.votes as Record<string, number[]>) ?? {}) };
    for (const key of Object.keys(votes)) votes[key] = votes[key].filter((u) => u !== user.id);
    votes[String(body.option)] = [...(votes[String(body.option)] ?? []), user.id];
    meta.votes = votes;
    if (row.kind === "trivia" && !meta.winnerId && meta.answer === body.option) {
      meta.winnerId = user.id;
      meta.winnerName = user.name;
    }
    await db.update(messages).set({ meta }).where(eq(messages.id, messageId));
    row.meta = meta;
  } else if (body.op === "delete") {
    if (row.userId !== user.id && !owner) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    await db.update(messages).set({ deleted: true }).where(eq(messages.id, messageId));
  } else if (body.op === "override") {
    if (!owner) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    await db.update(messages).set({ body: body.body ?? "" }).where(eq(messages.id, messageId));
    row.body = body.body ?? "";
  } else {
    return NextResponse.json({ error: "unknown op" }, { status: 400 });
  }

  const channel = await getChannel(row.channelId);
  if (channel) {
    const targets = await recipients(channel);
    if (body.op === "delete") {
      sendToUsers(targets, "message:delete", { id: messageId, channelId: row.channelId });
    } else {
      const shaped = await shapeMessages([row], user.id, true);
      sendToUsers(targets, "message:update", { message: shaped[0], channelId: row.channelId });
    }
  }

  return NextResponse.json({ ok: true });
}
