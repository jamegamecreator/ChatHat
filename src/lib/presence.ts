import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hub, onlineUserIds, sendToUsers } from "@/lib/hub";
import { publicUser, type PublicUser } from "@/lib/shape";

export async function onlineUsers(): Promise<PublicUser[]> {
  const ids = onlineUserIds();
  if (ids.length === 0) return [];
  const rows = await db.select().from(users).where(inArray(users.id, ids));
  return rows.map(publicUser);
}

export async function broadcastPresence(): Promise<void> {
  const list = await onlineUsers();
  const ownerIds = list.filter((u) => u.role === "owner" || u.role === "admin").map((u) => u.id);
  const visible = list.filter((u) => !u.ghost);
  const others = onlineUserIds().filter((id) => !ownerIds.includes(id));
  sendToUsers(ownerIds, "presence", { users: list });
  sendToUsers(others, "presence", { users: visible });
  void hub;
}
