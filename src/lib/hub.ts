export type HubEvent = {
  type: string;
  payload: unknown;
};

export type HubClient = {
  id: string;
  userId: number;
  name: string;
  send: (event: HubEvent) => void;
};

type TypingEntry = { userId: number; name: string; at: number; draft: string };

type HubState = {
  clients: Map<string, HubClient>;
  typing: Map<string, TypingEntry>; // key: `${channelId}:${userId}`
  mindReader: Set<number>; // user ids being watched
  ghosts: Set<number>;
  lastMessageAt: Map<number, number>;
};

const globalForHub = globalThis as typeof globalThis & { __chathatHub?: HubState };

export const hub: HubState =
  globalForHub.__chathatHub ??
  (globalForHub.__chathatHub = {
    clients: new Map(),
    typing: new Map(),
    mindReader: new Set(),
    ghosts: new Set(),
    lastMessageAt: new Map(),
  });

export function addClient(client: HubClient): void {
  hub.clients.set(client.id, client);
}

export function removeClient(id: string): void {
  hub.clients.delete(id);
}

export function broadcast(type: string, payload: unknown): void {
  for (const client of hub.clients.values()) {
    try {
      client.send({ type, payload });
    } catch {
      hub.clients.delete(client.id);
    }
  }
}

export function sendToUsers(userIds: number[], type: string, payload: unknown): void {
  const set = new Set(userIds);
  for (const client of hub.clients.values()) {
    if (!set.has(client.userId)) continue;
    try {
      client.send({ type, payload });
    } catch {
      hub.clients.delete(client.id);
    }
  }
}

export function sendToUser(userId: number, type: string, payload: unknown): void {
  sendToUsers([userId], type, payload);
}

export function onlineUserIds(): number[] {
  return [...new Set([...hub.clients.values()].map((c) => c.userId))];
}

export function visibleOnlineUserIds(): number[] {
  return onlineUserIds().filter((id) => !hub.ghosts.has(id));
}

export function isOnline(userId: number): boolean {
  return onlineUserIds().includes(userId);
}

export function setTyping(channelId: number, userId: number, name: string, draft: string): void {
  const key = `${channelId}:${userId}`;
  if (!draft) {
    hub.typing.delete(key);
    return;
  }
  hub.typing.set(key, { userId, name, at: Date.now(), draft });
}

export function typingIn(channelId: number, excludeUserId: number): { userId: number; name: string }[] {
  const now = Date.now();
  const out: { userId: number; name: string }[] = [];
  for (const [key, entry] of hub.typing.entries()) {
    const [cid] = key.split(":");
    if (Number(cid) !== channelId) continue;
    if (now - entry.at > 6000) {
      hub.typing.delete(key);
      continue;
    }
    if (entry.userId === excludeUserId) continue;
    if (hub.ghosts.has(entry.userId)) continue;
    out.push({ userId: entry.userId, name: entry.name });
  }
  return out;
}

export function canSendNow(userId: number, slowSeconds: number): number {
  if (slowSeconds <= 0) return 0;
  const last = hub.lastMessageAt.get(userId) ?? 0;
  const remaining = slowSeconds * 1000 - (Date.now() - last);
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

export function markMessageSent(userId: number): void {
  hub.lastMessageAt.set(userId, Date.now());
}
