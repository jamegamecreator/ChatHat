import { and, asc, eq, gt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { messages, settings, users } from "@/db/schema";
import { currentUser, ensureBootstrap, isOwner } from "@/lib/auth";
import { canAccess, getChannel, ownerIds, recipients } from "@/lib/channels";
import { canSendNow, markMessageSent, sendToUsers, typingIn } from "@/lib/hub";
import { applyPraiseKeywords, glitchText } from "@/lib/transform";
import { shapeMessages, type MessageRow } from "@/lib/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureBootstrap();
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const channelId = Number(url.searchParams.get("channelId"));
  const after = Number(url.searchParams.get("after") ?? 0);
  const channel = await getChannel(channelId);
  if (!channel) return NextResponse.json({ error: "channel not found" }, { status: 404 });
  if (!(await canAccess(user, channel))) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const where = after
    ? and(eq(messages.channelId, channelId), eq(messages.deleted, false), gt(messages.id, after))
    : and(eq(messages.channelId, channelId), eq(messages.deleted, false));

  const rows = await db.select().from(messages).where(where).orderBy(asc(messages.id)).limit(300);
  const payload = await shapeMessages(rows, user.id, isOwner(user));

  return NextResponse.json(
    {
      messages: payload,
      channel: {
        id: channel.id,
        name: channel.name,
        kind: channel.kind,
        code: channel.code,
        theme: channel.theme,
        locked: channel.locked,
        ownerId: channel.ownerId,
        phantom: channel.phantom,
      },
      typing: typingIn(channel.id, user.id),
    },
    { headers: { "Cache-Control": "no-store, must-revalidate" } },
  );
}

export async function POST(req: Request) {
  await ensureBootstrap();
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json()) as {
    channelId?: number;
    kind?: string;
    body?: string;
    mediaUrl?: string;
    mediaMime?: string;
    mediaName?: string;
    durationMs?: number;
    replyToId?: number;
    meta?: Record<string, unknown>;
    unlockAt?: string;
  };

  const channel = await getChannel(Number(body.channelId));
  if (!channel) return NextResponse.json({ error: "channel not found" }, { status: 404 });
  if (!(await canAccess(user, channel))) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const owner = isOwner(user);
  if (channel.locked && !owner) {
    return NextResponse.json({ error: "This channel is frozen by the Owner." }, { status: 423 });
  }

  const wait = canSendNow(user.id, user.slowSeconds);
  if (wait > 0 && !owner) {
    return NextResponse.json({ error: `Slow-mo curse active. Wait ${wait}s.` }, { status: 429 });
  }

  let text = (body.body ?? "").slice(0, 4000);
  const kind = body.kind ?? "text";

  if (!text.trim() && !body.mediaUrl && kind === "text") {
    return NextResponse.json({ error: "Message is empty." }, { status: 400 });
  }

  // Word-to-praise converter
  const kwRow = await db.select().from(settings).where(eq(settings.key, "praiseKeywords")).limit(1);
  const keywords = ((kwRow[0]?.value?.words as string[]) ?? []).filter(Boolean);
  if (!owner) text = applyPraiseKeywords(text, keywords);

  // Glitch matrix
  if (user.glitchUntil && user.glitchUntil.getTime() > Date.now() && text) {
    text = glitchText(text);
  }

  const shadow = user.shadowbanned && !owner;
  const unlockAt = body.unlockAt ? new Date(body.unlockAt) : null;

  const inserted = await db
    .insert(messages)
    .values({
      channelId: channel.id,
      userId: user.id,
      kind,
      body: text,
      mediaUrl: body.mediaUrl ?? null,
      mediaMime: body.mediaMime ?? null,
      mediaName: body.mediaName ?? null,
      durationMs: body.durationMs ?? null,
      replyToId: body.replyToId ?? null,
      meta: body.meta ?? {},
      unlockAt: unlockAt && !Number.isNaN(unlockAt.getTime()) ? unlockAt : null,
      shadow,
    })
    .returning();

  const created: MessageRow[] = [inserted[0]];

  // Echo chamber
  if (user.echoUntil && user.echoUntil.getTime() > Date.now()) {
    const copies = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < copies; i += 1) {
      const dup = await db
        .insert(messages)
        .values({
          channelId: channel.id,
          userId: user.id,
          kind,
          body: text,
          mediaUrl: body.mediaUrl ?? null,
          mediaMime: body.mediaMime ?? null,
          mediaName: body.mediaName ?? null,
          durationMs: body.durationMs ?? null,
          meta: { echo: true },
          shadow,
        })
        .returning();
      created.push(dup[0]);
    }
  }

  markMessageSent(user.id);
  await db.update(users).set({ status: user.status }).where(eq(users.id, user.id));

  const targets = await recipients(channel);
  const owners = await ownerIds();
  const finalAudience = shadow ? [...new Set([user.id, ...owners])] : targets;

  for (const row of created) {
    const forViewer = await shapeMessages([row], user.id, true);
    sendToUsers(finalAudience, "message", { message: forViewer[0], channelId: channel.id });
  }

  return NextResponse.json({ ok: true, messages: await shapeMessages(created, user.id, true) });
}
