import { NextResponse } from "next/server";
import { currentUser, ensureBootstrap, isOwner } from "@/lib/auth";
import { publicUser } from "@/lib/shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureBootstrap();
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ user: publicUser(user), isOwner: isOwner(user) });
}
