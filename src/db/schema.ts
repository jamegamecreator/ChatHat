import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    nameLower: text("name_lower").notNull(),
    passwordHash: text("password_hash").notNull(),
    bio: text("bio").notNull().default(""),
    avatar: text("avatar"),
    forcedAvatar: text("forced_avatar"),
    status: text("status").notNull().default("chilling"),
    role: text("role").notNull().default("user"),
    badges: jsonb("badges").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    powers: jsonb("powers").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    banned: boolean("banned").notNull().default(false),
    shadowbanned: boolean("shadowbanned").notNull().default(false),
    slowSeconds: integer("slow_seconds").notNull().default(0),
    glitchUntil: timestamp("glitch_until", { withTimezone: true }),
    echoUntil: timestamp("echo_until", { withTimezone: true }),
    ghost: boolean("ghost").notNull().default(false),
    innerCircle: jsonb("inner_circle").$type<number[]>().notNull().default(sql`'[]'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_name_lower_idx").on(t.nameLower)],
);

export const channels = pgTable(
  "channels",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    kind: text("kind").notNull().default("channel"), // global | channel | dm
    code: text("code"),
    ownerId: integer("owner_id"),
    phantom: boolean("phantom").notNull().default(false),
    locked: boolean("locked").notNull().default(false),
    theme: text("theme").notNull().default("none"),
    dmKey: text("dm_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("channels_kind_idx").on(t.kind), index("channels_dm_idx").on(t.dmKey)],
);

export const channelMembers = pgTable(
  "channel_members",
  {
    id: serial("id").primaryKey(),
    channelId: integer("channel_id").notNull(),
    userId: integer("user_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("channel_members_uniq").on(t.channelId, t.userId)],
);

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    channelId: integer("channel_id").notNull(),
    userId: integer("user_id").notNull(),
    kind: text("kind").notNull().default("text"),
    body: text("body").notNull().default(""),
    mediaUrl: text("media_url"),
    mediaMime: text("media_mime"),
    mediaName: text("media_name"),
    durationMs: integer("duration_ms"),
    replyToId: integer("reply_to_id"),
    reactions: jsonb("reactions").$type<Record<string, number[]>>().notNull().default(sql`'{}'::jsonb`),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    spoofName: text("spoof_name"),
    spoofAvatar: text("spoof_avatar"),
    unlockAt: timestamp("unlock_at", { withTimezone: true }),
    shadow: boolean("shadow").notNull().default(false),
    deleted: boolean("deleted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_channel_idx").on(t.channelId, t.createdAt)],
);

export const friends = pgTable(
  "friends",
  {
    id: serial("id").primaryKey(),
    requesterId: integer("requester_id").notNull(),
    addresseeId: integer("addressee_id").notNull(),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("friends_uniq").on(t.requesterId, t.addresseeId)],
);

export const media = pgTable("media", {
  id: text("id").primaryKey(),
  mime: text("mime").notNull(),
  name: text("name").notNull().default("file"),
  size: integer("size").notNull().default(0),
  data: text("data").notNull(),
  userId: integer("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
});

export const canvasItems = pgTable(
  "canvas_items",
  {
    id: serial("id").primaryKey(),
    channelId: integer("channel_id").notNull(),
    userId: integer("user_id").notNull(),
    kind: text("kind").notNull().default("stroke"),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("canvas_channel_idx").on(t.channelId)],
);
