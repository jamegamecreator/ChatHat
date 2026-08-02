import crypto from "node:crypto";
import { currentUser, ensureBootstrap, isOwner } from "@/lib/auth";
import { addClient, hub, removeClient, type HubEvent } from "@/lib/hub";
import { broadcastPresence } from "@/lib/presence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 3600;

export async function GET(req: Request) {
  await ensureBootstrap();
  const user = await currentUser(req);
  if (!user) return new Response("unauthorized", { status: 401 });

  const clientId = crypto.randomUUID();
  const encoder = new TextEncoder();

  if (isOwner(user) && user.ghost) hub.ghosts.add(user.id);

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const write = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };

      const send = (event: HubEvent) => {
        write(`data: ${JSON.stringify(event)}\n\n`);
      };

      addClient({ id: clientId, userId: user.id, name: user.name, send });
      // Many reverse proxies buffer small responses before flushing. Send a 2KB
      // comment preamble so the browser receives the stream head immediately.
      write(`:${" ".repeat(2048)}\n\n`);
      write(`retry: 2000\n\n`);
      send({ type: "hello", payload: { clientId, userId: user.id } });
      void broadcastPresence();

      const heartbeat = setInterval(() => {
        write(`: ping\n\n`);
      }, 15000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        removeClient(clientId);
        void broadcastPresence();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };

      req.signal.addEventListener("abort", cleanup);
    },
    cancel() {
      removeClient(clientId);
      void broadcastPresence();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
