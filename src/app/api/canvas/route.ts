import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { canvasItems } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { getChannel, recipients } from "@/lib/channels";
import { sendToUsers } from "@/lib/hub";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const channelId = Number(new URL(req.url).searchParams.get("channelId"));
  const rows = await db
    .select()
    .from(canvasItems)
    .where(eq(canvasItems.channelId, channelId))
    .orderBy(asc(canvasItems.id))
    .limit(1200);
  const strokes = rows.filter((r) => r.kind === "stroke").map((r) => r.data);
  const code = rows.filter((r) => r.kind === "code").at(-1)?.data ?? { text: "" };
  return NextResponse.json({ strokes, code });
}

export async function POST(req: Request) {
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as {
    channelId?: number;
    kind?: string;
    data?: Record<string, unknown>;
    clear?: boolean;
  };
  const channel = await getChannel(Number(body.channelId));
  if (!channel) return NextResponse.json({ error: "not found" }, { status: 404 });
  const targets = await recipients(channel);

  if (body.clear) {
    await db.delete(canvasItems).where(eq(canvasItems.channelId, channel.id));
    sendToUsers(targets, "canvas:clear", { channelId: channel.id });
    return NextResponse.json({ ok: true });
  }

  await db.insert(canvasItems).values({
    channelId: channel.id,
    userId: user.id,
    kind: body.kind ?? "stroke",
    data: body.data ?? {},
  });

  sendToUsers(
    targets.filter((t) => t !== user.id),
    body.kind === "code" ? "canvas:code" : "canvas:stroke",
    { channelId: channel.id, data: body.data },
  );
  return NextResponse.json({ ok: true });
}
