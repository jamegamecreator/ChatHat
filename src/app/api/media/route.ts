import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { media } from "@/db/schema";
import { currentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 6 * 1024 * 1024;

export async function POST(req: Request) {
  const user = await currentUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as { dataUrl?: string; name?: string };
    const dataUrl = body.dataUrl ?? "";
    const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
    if (!match) return NextResponse.json({ error: "Invalid file data." }, { status: 400 });
    const mime = match[1];
    const base64 = match[2];
    const size = Math.floor((base64.length * 3) / 4);
    if (size > MAX_BYTES) {
      return NextResponse.json({ error: "File too large (max 6MB)." }, { status: 413 });
    }
    const id = crypto.randomUUID().replace(/-/g, "");
    await db.insert(media).values({
      id,
      mime,
      name: (body.name ?? "file").slice(0, 120),
      size,
      data: base64,
      userId: user.id,
    });
    return NextResponse.json({ url: `/api/media/${id}`, mime, size, name: body.name ?? "file" });
  } catch (err) {
    console.error("upload error", err);
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
