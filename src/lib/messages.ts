import type { messages } from "@/db/schema";
import { usersByIds, type MessagePayload } from "@/lib/shape";

export type MessageRow = typeof messages.$inferSelect;

export async function shapeMessages(
  rows: MessageRow[],
  viewerId: number,
  viewerIsOwner: boolean,
): Promise<MessagePayload[]> {
  const authors = await usersByIds(rows.map((r) => r.userId));
  const now = Date.now();
  return rows
    .filter((r) => !r.shadow || r.userId === viewerId || viewerIsOwner)
    .map((r) => {
      const author = authors[r.userId];
      const locked = Boolean(r.unlockAt && r.unlockAt.getTime() > now && r.userId !== viewerId);
      return {
        id: r.id,
        channelId: r.channelId,
        userId: r.userId,
        kind: r.kind,
        body: locked ? "" : r.body,
        mediaUrl: locked ? null : r.mediaUrl,
        mediaMime: r.mediaMime,
        mediaName: r.mediaName,
        durationMs: r.durationMs,
        replyToId: r.replyToId,
        reactions: r.reactions ?? {},
        meta: r.meta ?? {},
        authorName: r.spoofName ?? author?.name ?? "Unknown",
        authorAvatar: r.spoofAvatar ?? author?.avatar ?? null,
        authorRole: r.spoofName ? "user" : author?.role ?? "user",
        authorBadges: r.spoofName ? [] : author?.badges ?? [],
        unlockAt: r.unlockAt ? r.unlockAt.toISOString() : null,
        locked,
        shadow: r.shadow,
        createdAt: r.createdAt.toISOString(),
      };
    });
}
