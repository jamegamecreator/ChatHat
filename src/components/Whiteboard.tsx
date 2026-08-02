"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CodeIcon, PencilIcon } from "@/components/icons";
import { Btn } from "@/components/ui";
import { api } from "@/lib/client/api";
import { useApp } from "@/lib/client/app-context";

type Stroke = { points: number[][]; color: string; width: number };

export default function Whiteboard({ channelId }: { channelId: number }) {
  const { subscribe, toast } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const drawing = useRef<Stroke | null>(null);
  const [color, setColor] = useState("#0a84ff");
  const [tab, setTab] = useState<"draw" | "code">("draw");
  const [code, setCode] = useState("");
  const codeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const stroke of strokesRef.current) {
      ctx.beginPath();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      stroke.points.forEach(([x, y], i) => {
        const px = x * canvas.width;
        const py = y * canvas.height;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const res = await api<{ strokes: Stroke[]; code: { text?: string } }>(`/api/canvas?channelId=${channelId}`);
        strokesRef.current = res.strokes ?? [];
        setCode(res.code?.text ?? "");
        redraw();
      } catch {
        /* silent */
      }
    })();
  }, [channelId, redraw]);

  useEffect(() => {
    const unsub = subscribe((ev) => {
      const p = ev.payload as Record<string, unknown>;
      if (Number(p.channelId) !== channelId) return;
      if (ev.type === "canvas:stroke") {
        strokesRef.current.push(p.data as Stroke);
        redraw();
      } else if (ev.type === "canvas:clear") {
        strokesRef.current = [];
        redraw();
      } else if (ev.type === "canvas:code") {
        setCode(String((p.data as { text?: string })?.text ?? ""));
      }
    });
    return unsub;
  }, [channelId, subscribe, redraw]);

  function pos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
  }

  return (
    <div className="pt-1">
      <div className="mb-3 flex gap-2">
        <Btn small tone={tab === "draw" ? "accent" : "ghost"} onClick={() => setTab("draw")}>
          <span className="flex items-center gap-1.5">
            <PencilIcon size={14} /> Sketch
          </span>
        </Btn>
        <Btn small tone={tab === "code" ? "accent" : "ghost"} onClick={() => setTab("code")}>
          <span className="flex items-center gap-1.5">
            <CodeIcon size={14} /> Code
          </span>
        </Btn>
      </div>

      {tab === "draw" ? (
        <>
          <canvas
            ref={canvasRef}
            width={640}
            height={420}
            className="w-full touch-none rounded-[20px] border"
            style={{ background: "var(--card-solid)", borderColor: "var(--border)" }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drawing.current = { points: [pos(e)], color, width: 3 };
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              drawing.current.points.push(pos(e));
              strokesRef.current = [...strokesRef.current.filter((s) => s !== drawing.current), drawing.current];
              redraw();
            }}
            onPointerUp={() => {
              const stroke = drawing.current;
              drawing.current = null;
              if (!stroke) return;
              void api("/api/canvas", { method: "POST", json: { channelId, kind: "stroke", data: stroke } }).catch(() => {});
            }}
          />
          <div className="mt-3 flex items-center gap-2">
            {["#0a84ff", "#ff375f", "#30d158", "#ffd60a", "#bf5af2", "#111111"].map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className="press spring h-8 w-8 rounded-full border-2"
                style={{ background: c, borderColor: color === c ? "var(--text)" : "transparent" }}
              />
            ))}
            <div className="flex-1" />
            <Btn
              small
              tone="danger"
              onClick={() => {
                strokesRef.current = [];
                redraw();
                void api("/api/canvas", { method: "POST", json: { channelId, clear: true } });
              }}
            >
              Clear
            </Btn>
          </div>
        </>
      ) : (
        <>
          <textarea
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (codeTimer.current) clearTimeout(codeTimer.current);
              codeTimer.current = setTimeout(() => {
                void api("/api/canvas", {
                  method: "POST",
                  json: { channelId, kind: "code", data: { text: e.target.value } },
                }).catch(() => toast("Sync failed", "danger"));
              }, 500);
            }}
            rows={14}
            spellCheck={false}
            placeholder="// collaborate on code in real time"
            className="field w-full rounded-[20px] p-4 font-mono text-[13px] leading-relaxed outline-none"
          />
          <p className="mt-2 text-[12px]" style={{ color: "var(--muted)" }}>
            Live-synced with everyone in this channel.
          </p>
        </>
      )}
    </div>
  );
}
