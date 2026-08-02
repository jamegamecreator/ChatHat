import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { channels, users } from "@/db/schema";

const SECRET = process.env.CHATHAT_SECRET ?? "chathat-super-secret-key-2026";

export const OWNER_NAME = "Jaber";
export const OWNER_PASSWORD = "@Jaber1012518";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 32).toString("hex");
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

export function signToken(userId: number): string {
  const payload = b64url(JSON.stringify({ uid: userId, iat: Date.now() }));
  const sig = crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyToken(token: string | null | undefined): number | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
  if (expected.length !== sig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { uid?: number };
    return typeof data.uid === "number" ? data.uid : null;
  } catch {
    return null;
  }
}

export type DbUser = typeof users.$inferSelect;

export function tokenFromRequest(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (header?.startsWith("Bearer ")) return header.slice(7);
  const url = new URL(req.url);
  return url.searchParams.get("token");
}

export async function currentUser(req: Request): Promise<DbUser | null> {
  const uid = verifyToken(tokenFromRequest(req));
  if (!uid) return null;
  const rows = await db.select().from(users).where(eq(users.id, uid)).limit(1);
  const user = rows[0];
  if (!user || user.banned) return null;
  return user;
}

export function isOwner(user: { name: string; role: string } | null | undefined): boolean {
  if (!user) return false;
  return user.role === "owner" || user.name.toLowerCase() === OWNER_NAME.toLowerCase();
}

export function hasPower(user: DbUser | null, power: string): boolean {
  if (!user) return false;
  if (isOwner(user)) return true;
  return user.role === "admin" && (user.powers ?? []).includes(power);
}

let bootstrapped = false;

export async function ensureBootstrap(): Promise<void> {
  if (bootstrapped) return;
  const owner = await db.select().from(users).where(eq(users.nameLower, OWNER_NAME.toLowerCase())).limit(1);
  if (owner.length === 0) {
    await db
      .insert(users)
      .values({
        name: OWNER_NAME,
        nameLower: OWNER_NAME.toLowerCase(),
        passwordHash: hashPassword(OWNER_PASSWORD),
        bio: "Supreme owner of ChatHat.",
        role: "owner",
        status: "coding",
        badges: ["Owner", "Server Legend"],
      })
      .onConflictDoNothing();
  } else if (owner[0].role !== "owner") {
    await db.update(users).set({ role: "owner" }).where(eq(users.id, owner[0].id));
  }

  const global = await db.select().from(channels).where(eq(channels.kind, "global")).limit(1);
  if (global.length === 0) {
    await db.insert(channels).values({ name: "Global Chat", kind: "global", code: "global" });
  }
  bootstrapped = true;
}

export async function globalChannelId(): Promise<number> {
  await ensureBootstrap();
  const rows = await db.select().from(channels).where(eq(channels.kind, "global")).limit(1);
  return rows[0]?.id ?? 1;
}
