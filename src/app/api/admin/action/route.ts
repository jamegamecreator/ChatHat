import { and, eq, gt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { channelMembers, channels, messages, settings, users } from "@/db/schema";
import { currentUser, ensureBootstrap, hasPower, isOwner } from "@/lib/auth";
import { getChannel, joinChannel, randomCode, recipients } from "@/lib/channels";
import { broadcast, hub, onlineUserIds, sendToUser, sendToUsers } from "@/lib/hub";
import { broadcastPresence } from "@/lib/presence";
import { shapeMessages } from "@/lib/messages";
import { publicUser } from "@/lib/shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = {
  action?: string;
  targetId?: number | "all";
  value?: unknown;
  seconds?: number;
  channelId?: number;
  messageId?: number;
  on?: boolean;
  text?: string;
};

function audience(targetId: number | "all" | undefined, selfId: number): number[] {
  if (targetId === "all" || targetId === undefined) {
    return onlineUserIds().filter((id) => id !== selfId);
  }
  return [Number(targetId)];
}

export async function POST(req: Request) {
  await ensureBootstrap();
  const me = await currentUser(req);
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const owner = isOwner(me);
  const body = (await req.json()) as Body;
  const action = body.action ?? "";
  if (!owner && !hasPower(me, action)) {
    return NextResponse.json({ error: "You lack the required privilege." }, { status: 403 });
  }

  const targets = audience(body.targetId, me.id);
  const seconds = Math.min(Math.max(Number(body.seconds ?? 8), 1), 300);

  switch (action) {
    case "omnicast": {
      sendToUsers(targets, "fx:omnicast", { text: String(body.text ?? "MESSAGE BY JABER"), from: me.name });
      return NextResponse.json({ ok: true, message: `Omni-Cast sent to ${targets.length} screen(s).` });
    }
    case "mindreader": {
      const id = Number(body.targetId);
      if (body.on === false) hub.mindReader.delete(id);
      else hub.mindReader.add(id);
      return NextResponse.json({ ok: true, message: body.on === false ? "Mind Reader off." : "Mind Reader engaged." });
    }
    case "glitch": {
      const until = new Date(Date.now() + 60_000);
      await db.update(users).set({ glitchUntil: until }).where(eq(users.id, Number(body.targetId)));
      sendToUser(Number(body.targetId), "fx:toast", { text: "Your words feel... corrupted.", tone: "danger" });
      return NextResponse.json({ ok: true, message: "Glitch Matrix active for 60s." });
    }
    case "doppelganger": {
      const targetRows = await db.select().from(users).where(eq(users.id, Number(body.targetId))).limit(1);
      const victim = targetRows[0];
      if (!victim) return NextResponse.json({ error: "user not found" }, { status: 404 });
      const channel = await getChannel(Number(body.channelId));
      if (!channel) return NextResponse.json({ error: "channel not found" }, { status: 404 });
      const inserted = await db
        .insert(messages)
        .values({
          channelId: channel.id,
          userId: victim.id,
          body: String(body.text ?? ""),
          spoofName: victim.name,
          spoofAvatar: victim.forcedAvatar ?? victim.avatar,
        })
        .returning();
      const shaped = await shapeMessages(inserted, me.id, true);
      sendToUsers(await recipients(channel), "message", { message: shaped[0], channelId: channel.id });
      return NextResponse.json({ ok: true, message: `Impersonated ${victim.name}.` });
    }
    case "chaos": {
      sendToUsers(targets, "fx:chaos", { mode: String(body.value ?? "flip"), seconds });
      return NextResponse.json({ ok: true, message: "UI Chaos unleashed." });
    }
    case "frost": {
      sendToUsers(targets, "fx:frost", { seconds });
      return NextResponse.json({ ok: true, message: `Frost Lock for ${seconds}s.` });
    }
    case "slowmo": {
      await db.update(users).set({ slowSeconds: seconds }).where(eq(users.id, Number(body.targetId)));
      sendToUser(Number(body.targetId), "fx:toast", { text: `Slow-mo curse: ${seconds}s cooldown.`, tone: "danger" });
      return NextResponse.json({ ok: true, message: `Slow-mo ${seconds}s applied.` });
    }
    case "nuke": {
      sendToUsers(onlineUserIds(), "fx:nuke", { text: String(body.text ?? "PRIORITY MESSAGE FROM JABER") });
      return NextResponse.json({ ok: true, message: "Nuke detonated." });
    }
    case "echo": {
      const until = new Date(Date.now() + 300_000);
      await db.update(users).set({ echoUntil: until }).where(eq(users.id, Number(body.targetId)));
      return NextResponse.json({ ok: true, message: "Echo Chamber active for 5 minutes." });
    }
    case "gravity": {
      sendToUsers(targets, "fx:gravity", { seconds });
      return NextResponse.json({ ok: true, message: "Gravity dropped." });
    }
    case "thanos": {
      const id = Number(body.targetId);
      const victimRows = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (!victimRows[0]) return NextResponse.json({ error: "user not found" }, { status: 404 });
      if (isOwner(victimRows[0])) return NextResponse.json({ error: "Cannot erase the Owner." }, { status: 400 });
      sendToUser(id, "fx:dust", {});
      setTimeout(() => {
        void (async () => {
          try {
            await db.delete(messages).where(eq(messages.userId, id));
            await db.delete(channelMembers).where(eq(channelMembers.userId, id));
            await db.delete(users).where(eq(users.id, id));
            sendToUser(id, "force:logout", { reason: "You have been erased." });
            await broadcastPresence();
          } catch (err) {
            console.error("thanos error", err);
          }
        })();
      }, 3200);
      return NextResponse.json({ ok: true, message: "Perfectly balanced." });
    }
    case "flashbang": {
      sendToUsers(targets, "fx:flash", {});
      return NextResponse.json({ ok: true, message: "Flashbang out!" });
    }
    case "badge": {
      const id = Number(body.targetId);
      const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (!rows[0]) return NextResponse.json({ error: "user not found" }, { status: 404 });
      const badge = String(body.value ?? "").slice(0, 30);
      const next = badge
        ? [...new Set([...(rows[0].badges ?? []), badge])]
        : [];
      const updated = await db.update(users).set({ badges: next }).where(eq(users.id, id)).returning();
      broadcast("user:update", { user: publicUser(updated[0]) });
      return NextResponse.json({ ok: true, message: badge ? `Badge "${badge}" bestowed.` : "Badges cleared." });
    }
    case "avatarswap": {
      const id = Number(body.targetId);
      const value = body.value ? String(body.value) : null;
      const updated = await db.update(users).set({ forcedAvatar: value }).where(eq(users.id, id)).returning();
      broadcast("user:update", { user: publicUser(updated[0]) });
      return NextResponse.json({ ok: true, message: value ? "Avatar hijacked." : "Avatar restored." });
    }
    case "keywords": {
      const words = Array.isArray(body.value) ? (body.value as string[]).map(String).slice(0, 25) : [];
      await db
        .insert(settings)
        .values({ key: "praiseKeywords", value: { words } })
        .onConflictDoUpdate({ target: settings.key, set: { value: { words } } });
      return NextResponse.json({ ok: true, message: `${words.length} keyword(s) armed.` });
    }
    case "spotlight": {
      sendToUsers(targets, "fx:spotlight", { seconds });
      return NextResponse.json({ ok: true, message: "Lights out." });
    }
    case "confetti": {
      broadcast("fx:confetti", {});
      return NextResponse.json({ ok: true, message: "Top-hat storm released." });
    }
    case "rewind": {
      const minutes = Math.max(1, Number(body.value ?? 5));
      const cutoff = new Date(Date.now() - minutes * 60_000);
      const channelId = Number(body.channelId);
      await db
        .update(messages)
        .set({ deleted: true })
        .where(and(eq(messages.channelId, channelId), gt(messages.createdAt, cutoff)));
      const channel = await getChannel(channelId);
      if (channel) sendToUsers(await recipients(channel), "chat:reload", { channelId });
      return NextResponse.json({ ok: true, message: `Rewound ${minutes} minute(s).` });
    }
    case "vault": {
      const name = String(body.value ?? "Phantom Vault").slice(0, 30);
      const created = await db
        .insert(channels)
        .values({ name, kind: "channel", code: randomCode(), ownerId: me.id, phantom: true })
        .returning();
      await joinChannel(created[0].id, me.id);
      sendToUser(me.id, "channels:refresh", {});
      return NextResponse.json({ ok: true, message: `Vault "${name}" created (code ${created[0].code}).` });
    }
    case "ghost": {
      const on = body.on ?? !hub.ghosts.has(me.id);
      if (on) hub.ghosts.add(me.id);
      else hub.ghosts.delete(me.id);
      await db.update(users).set({ ghost: on }).where(eq(users.id, me.id));
      await broadcastPresence();
      return NextResponse.json({ ok: true, message: on ? "Ghost mode ON." : "Ghost mode OFF." });
    }
    case "purge": {
      const channelId = Number(body.channelId);
      await db.update(messages).set({ deleted: true }).where(eq(messages.channelId, channelId));
      const channel = await getChannel(channelId);
      if (channel) sendToUsers(await recipients(channel), "chat:reload", { channelId });
      return NextResponse.json({ ok: true, message: "Chat purged." });
    }
    case "lockdown": {
      const channelId = Number(body.channelId);
      const channel = await getChannel(channelId);
      if (!channel) return NextResponse.json({ error: "channel not found" }, { status: 404 });
      const next = body.on ?? !channel.locked;
      await db.update(channels).set({ locked: next }).where(eq(channels.id, channelId));
      sendToUsers(await recipients(channel), "channel:update", { channelId, locked: next });
      return NextResponse.json({ ok: true, message: next ? "Channel frozen." : "Channel unfrozen." });
    }
    case "shadowban": {
      const id = Number(body.targetId);
      const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (!rows[0]) return NextResponse.json({ error: "user not found" }, { status: 404 });
      const next = body.on ?? !rows[0].shadowbanned;
      const updated = await db.update(users).set({ shadowbanned: next }).where(eq(users.id, id)).returning();
      broadcast("user:update", { user: publicUser(updated[0]) });
      return NextResponse.json({ ok: true, message: next ? "Banished to the Shadow Realm." : "Released from shadows." });
    }
    case "theme": {
      sendToUsers(targets, "fx:theme", { theme: String(body.value ?? "obsidian") });
      return NextResponse.json({ ok: true, message: "Theme override pushed." });
    }
    case "summon": {
      const channelId = Number(body.channelId);
      const channel = await getChannel(channelId);
      if (!channel) return NextResponse.json({ error: "channel not found" }, { status: 404 });
      for (const id of targets) {
        if (channel.kind !== "global") await joinChannel(channelId, id);
      }
      sendToUsers(targets, "fx:summon", { channelId, name: channel.name });
      return NextResponse.json({ ok: true, message: `Summoned ${targets.length} soul(s).` });
    }
    case "puppeteer": {
      const messageId = Number(body.messageId);
      const rows = await db.select().from(messages).where(eq(messages.id, messageId)).limit(1);
      if (!rows[0]) return NextResponse.json({ error: "message not found" }, { status: 404 });
      await db.update(messages).set({ body: String(body.text ?? "") }).where(eq(messages.id, messageId));
      const channel = await getChannel(rows[0].channelId);
      if (channel) sendToUsers(await recipients(channel), "chat:reload", { channelId: channel.id });
      return NextResponse.json({ ok: true, message: "History rewritten." });
    }
    case "ban": {
      const id = Number(body.targetId);
      const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (!rows[0]) return NextResponse.json({ error: "user not found" }, { status: 404 });
      if (isOwner(rows[0])) return NextResponse.json({ error: "Cannot ban the Owner." }, { status: 400 });
      const kickOnly = body.value === "kick";
      if (!kickOnly) await db.update(users).set({ banned: true }).where(eq(users.id, id));
      sendToUser(id, "force:logout", { reason: kickOnly ? "You were kicked by Jaber." : "You were banned by Jaber." });
      await broadcastPresence();
      return NextResponse.json({ ok: true, message: kickOnly ? "User kicked." : "Ban hammer dropped." });
    }
    case "privilege": {
      const id = Number(body.targetId);
      const powers = Array.isArray(body.value) ? (body.value as string[]).map(String) : [];
      const role = powers.length > 0 ? "admin" : "user";
      const updated = await db.update(users).set({ powers, role }).where(eq(users.id, id)).returning();
      broadcast("user:update", { user: publicUser(updated[0]) });
      sendToUser(id, "fx:toast", { text: "Jaber has granted you powers.", tone: "success" });
      return NextResponse.json({ ok: true, message: `Granted ${powers.length} power(s).` });
    }
    case "unban": {
      const id = Number(body.targetId);
      await db.update(users).set({ banned: false, shadowbanned: false, slowSeconds: 0 }).where(eq(users.id, id));
      return NextResponse.json({ ok: true, message: "User restored." });
    }
    case "clearcurse": {
      const id = Number(body.targetId);
      await db
        .update(users)
        .set({ glitchUntil: null, echoUntil: null, slowSeconds: 0, shadowbanned: false, forcedAvatar: null })
        .where(eq(users.id, id));
      const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
      if (rows[0]) broadcast("user:update", { user: publicUser(rows[0]) });
      return NextResponse.json({ ok: true, message: "All curses lifted." });
    }
    default:
      return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  }
}
