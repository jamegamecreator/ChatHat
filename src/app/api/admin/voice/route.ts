import { NextResponse } from "next/server";
import { currentUser, isOwner } from "@/lib/auth";
import { hub, sendToUsers } from "@/lib/hub";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await currentUser(req);
  if (!user || !isOwner(user)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = (await req.json()) as { audio?: string };
  if (!body.audio) return NextResponse.json({ error: "no audio" }, { status: 400 });
  const targets = [...new Set([...hub.clients.values()].map((c) => c.userId))].filter((id) => id !== user.id);
  sendToUsers(targets, "fx:voice", { audio: body.audio, from: user.name });
  return NextResponse.json({ ok: true, listeners: targets.length });
}
