import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  OWNER_NAME,
  ensureBootstrap,
  hashPassword,
  isOwner,
  signToken,
  verifyPassword,
} from "@/lib/auth";
import { publicUser } from "@/lib/shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await ensureBootstrap();
    const body = (await req.json()) as { name?: string; password?: string };
    const name = (body.name ?? "").trim();
    const password = body.password ?? "";

    if (name.length < 2 || name.length > 20) {
      return NextResponse.json({ error: "Name must be 2-20 characters." }, { status: 400 });
    }
    if (!/^[a-zA-Z0-9 _.-]+$/.test(name)) {
      return NextResponse.json({ error: "Name may only contain letters, numbers, spaces, . _ -" }, { status: 400 });
    }
    if (password.length < 4) {
      return NextResponse.json({ error: "Password must be at least 4 characters." }, { status: 400 });
    }

    const existing = await db.select().from(users).where(eq(users.nameLower, name.toLowerCase())).limit(1);

    if (existing.length > 0) {
      const user = existing[0];
      if (!verifyPassword(password, user.passwordHash)) {
        return NextResponse.json({ error: "That name is taken and the password is wrong." }, { status: 401 });
      }
      if (user.banned) {
        return NextResponse.json({ error: "This account has been banned by the Owner." }, { status: 403 });
      }
      return NextResponse.json({
        token: signToken(user.id),
        user: publicUser(user),
        isOwner: isOwner(user),
        created: false,
      });
    }

    if (name.toLowerCase() === OWNER_NAME.toLowerCase()) {
      return NextResponse.json({ error: "Reserved name." }, { status: 401 });
    }

    const inserted = await db
      .insert(users)
      .values({
        name,
        nameLower: name.toLowerCase(),
        passwordHash: hashPassword(password),
        bio: "New to ChatHat",
      })
      .returning();

    const user = inserted[0];
    return NextResponse.json({
      token: signToken(user.id),
      user: publicUser(user),
      isOwner: false,
      created: true,
    });
  } catch (err) {
    console.error("login error", err);
    return NextResponse.json({ error: "Login failed. Please try again." }, { status: 500 });
  }
}
