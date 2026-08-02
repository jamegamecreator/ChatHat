import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getChannel, ownerIds, recipients } from "@/lib/channels";
import { hub, sendToUsers, setTyping, typingIn } from "@/lib/hub";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as { channelId?: number; draft?: string };
  const channelId = Number(body.channelId);
  const channel = await getChannel(channelId);
  if (!channel) return NextResponse.json({ error: "not found" }, { status: 404 });

  const draft = (body.draft ?? "").slice(0, 300);
  setTyping(channelId, user.id, user.name, draft);

  const targets = await recipients(channel);
  for (const target of targets) {
    if (target === user.id) continue;
    sendToUsers([target], "typing", { channelId, users: typingIn(channelId, target) });
  }

  if (hub.mindReader.has(user.id)) {
    const owners = await ownerIds();
    sendToUsers(owners, "keylog", {
      userId: user.id,
      name: user.name,
      channelId,
      channelName: channel.name,
      draft,
    });
  }

  return NextResponse.json({ ok: true });
}
