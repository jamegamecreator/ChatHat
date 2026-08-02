import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { broadcast } from "@/lib/hub";
import { publicUser } from "@/lib/shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = ["chilling", "coding", "music", "gaming", "away", "focus"];

export async function PATCH(req: Request) {
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json()) as { bio?: string; avatar?: string | null; status?: string };

  const patch: Partial<typeof users.$inferInsert> = {};
  if (typeof body.bio === "string") patch.bio = body.bio.slice(0, 240);
  if (body.avatar !== undefined) patch.avatar = body.avatar;
  if (body.status && STATUSES.includes(body.status)) patch.status = body.status;

  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "nothing to update" }, { status: 400 });

  const updated = await db.update(users).set(patch).where(eq(users.id, user.id)).returning();
  const shaped = publicUser(updated[0]);
  broadcast("user:update", { user: shaped });
  return NextResponse.json({ user: shaped });
}
