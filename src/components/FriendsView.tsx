"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, UserName } from "@/components/Logo";
import { Btn, Card, SectionTitle } from "@/components/ui";
import { CheckSquareIcon, CloudRainIcon, LotusIcon, MusicNoteIcon, StarIcon, StatusDot, StatusIcon, WaveIcon } from "@/components/icons";
import { api } from "@/lib/client/api";
import { useApp } from "@/lib/client/app-context";
import { STATUS_AURAS, type PublicUser } from "@/lib/client/types";

type FriendsData = {
  friends: PublicUser[];
  incoming: { id: number; user: PublicUser }[];
  outgoing: { id: number; user: PublicUser }[];
  directory: PublicUser[];
  innerCircle: number[];
};

const AMBIENT: { id: string; label: string; Icon: (p: { size?: number }) => React.JSX.Element }[] = [
  { id: "rain", label: "Rain", Icon: CloudRainIcon },
  { id: "lofi", label: "Lo-fi", Icon: MusicNoteIcon },
  { id: "synth", label: "Synthwave", Icon: WaveIcon },
];

function useAmbient() {
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{ stop: () => void } | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = useCallback(() => {
    nodesRef.current?.stop();
    nodesRef.current = null;
    setPlaying(null);
  }, []);

  const play = useCallback(
    (kind: string) => {
      nodesRef.current?.stop();
      const Ctor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = ctxRef.current ?? new Ctor();
      ctxRef.current = ctx;
      void ctx.resume();

      const master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);

      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = kind === "rain" ? "highpass" : "lowpass";
      filter.frequency.value = kind === "rain" ? 900 : 420;
      noise.connect(filter).connect(master);
      noise.start();

      const extras: OscillatorNode[] = [];
      if (kind !== "rain") {
        const chords = kind === "lofi" ? [174.6, 220, 261.6] : [110, 164.8, 220, 277.2];
        for (const freq of chords) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = kind === "lofi" ? "sine" : "sawtooth";
          osc.frequency.value = freq;
          gain.gain.value = kind === "lofi" ? 0.1 : 0.05;
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.frequency.value = 0.12;
          lfoGain.gain.value = 0.05;
          lfo.connect(lfoGain).connect(gain.gain);
          lfo.start();
          osc.connect(gain).connect(master);
          osc.start();
          extras.push(osc, lfo);
        }
      }

      nodesRef.current = {
        stop: () => {
          try {
            noise.stop();
            extras.forEach((o) => o.stop());
            master.disconnect();
          } catch {
            /* noop */
          }
        },
      };
      setPlaying(kind);
    },
    [],
  );

  useEffect(() => () => nodesRef.current?.stop(), []);
  return { playing, play, stop };
}

export default function FriendsView() {
  const { me, toast, refreshChannels, openChannel, zen, setZen, innerCircle, setInnerCircle, presence } = useApp();
  const [data, setData] = useState<FriendsData | null>(null);
  const [query, setQuery] = useState("");
  const ambient = useAmbient();

  const load = useCallback(async () => {
    try {
      const res = await api<FriendsData>("/api/friends");
      setData(res);
      setInnerCircle(res.innerCircle ?? []);
    } catch {
      toast("Could not load friends", "danger");
    }
  }, [toast, setInnerCircle]);

  useEffect(() => {
    void load();
  }, [load]);

  const onlineIds = new Set(presence.map((p) => p.id));
  const results =
    query.trim().length > 0
      ? (data?.directory ?? []).filter((u) => u.name.toLowerCase().includes(query.trim().toLowerCase()))
      : [];

  async function openDm(userId: number) {
    try {
      const res = await api<{ channel: { id: number } }>("/api/friends", { method: "PATCH", json: { dmWith: userId } });
      await refreshChannels();
      openChannel(res.channel.id);
    } catch {
      toast("Could not open DM", "danger");
    }
  }

  return (
    <div className="px-4 pb-[120px] pt-2">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search people by name"
        className="field w-full rounded-full px-4 py-2.5 text-[14.5px] outline-none"
      />

      {results.length > 0 ? (
        <>
          <SectionTitle>Results</SectionTitle>
          <div className="space-y-2">
            {results.map((u) => (
              <Card key={u.id} className="flex items-center gap-3">
                <Avatar user={u} size={40} />
                <div className="min-w-0 flex-1">
                  <UserName name={u.name} role={u.role} className="text-[15px] font-semibold" />
                  <div className="truncate text-[12.5px]" style={{ color: "var(--muted)" }}>
                    {u.bio || STATUS_AURAS[u.status]?.label}
                  </div>
                </div>
                <Btn
                  small
                  tone="ghost"
                  onClick={async () => {
                    await api("/api/friends", { method: "POST", json: { userId: u.id } });
                    toast(`Friend request sent to ${u.name}`, "success");
                    void load();
                  }}
                >
                  Add
                </Btn>
                <Btn small onClick={() => void openDm(u.id)}>
                  DM
                </Btn>
              </Card>
            ))}
          </div>
        </>
      ) : null}

      {data && data.incoming.length > 0 ? (
        <>
          <SectionTitle>Requests</SectionTitle>
          <div className="space-y-2">
            {data.incoming.map((r) => (
              <Card key={r.id} className="flex items-center gap-3">
                <Avatar user={r.user} size={38} />
                <div className="flex-1 text-[15px] font-semibold">{r.user?.name}</div>
                <Btn
                  small
                  onClick={async () => {
                    await api("/api/friends", { method: "PATCH", json: { requestId: r.id, accept: true } });
                    void load();
                  }}
                >
                  Accept
                </Btn>
                <Btn
                  small
                  tone="ghost"
                  onClick={async () => {
                    await api("/api/friends", { method: "PATCH", json: { requestId: r.id, accept: false } });
                    void load();
                  }}
                >
                  Ignore
                </Btn>
              </Card>
            ))}
          </div>
        </>
      ) : null}

      <SectionTitle>Friends</SectionTitle>
      <div className="space-y-2">
        {(data?.friends ?? []).length === 0 ? (
          <Card>
            <p className="text-[13.5px]" style={{ color: "var(--muted)" }}>
              Search for someone above to add your first friend.
            </p>
          </Card>
        ) : null}
        {(data?.friends ?? []).map((u) => {
          const inCircle = innerCircle.includes(u.id);
          return (
            <Card key={u.id} className="flex items-center gap-3">
              <Avatar user={u} size={42} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <UserName name={u.name} role={u.role} className="text-[15px] font-semibold" />
                  {onlineIds.has(u.id) ? <StatusDot tone="online" /> : null}
                </div>
                <div className="flex items-center gap-1.5 truncate text-[12.5px]" style={{ color: "var(--muted)" }}>
                  <StatusIcon status={u.status} size={13} />
                  <span className="truncate">{u.bio || STATUS_AURAS[u.status]?.label}</span>
                </div>
              </div>
              <button
                title="Inner circle"
                onClick={async () => {
                  const next = inCircle ? innerCircle.filter((id) => id !== u.id) : [...innerCircle, u.id];
                  setInnerCircle(next);
                  await api("/api/friends", { method: "PATCH", json: { innerCircle: next } });
                }}
                className="press spring rounded-full px-2.5 py-2"
                style={{ background: inCircle ? "var(--accent)" : "var(--field)", color: inCircle ? "#fff" : "var(--muted)" }}
                aria-label={inCircle ? "Remove from inner circle" : "Add to inner circle"}
              >
                <StarIcon filled={inCircle} size={16} />
              </button>
              <Btn small onClick={() => void openDm(u.id)}>
                Chat
              </Btn>
            </Card>
          );
        })}
      </div>

      <SectionTitle>Zen & Focus Bubble</SectionTitle>
      <Card>
        <button
          onClick={() => {
            setZen(!zen);
            toast(!zen ? "Zen mode on — only your inner circle can ping you." : "Zen mode off", "info");
          }}
          className="press spring flex w-full items-center justify-between rounded-[16px] px-3 py-2"
          style={{ background: "var(--field)" }}
        >
          <span className="flex items-center gap-1.5 text-[14.5px] font-semibold">
            <LotusIcon size={16} /> Mute everyone except
            <StarIcon filled size={13} /> inner circle
          </span>
          <span style={{ color: zen ? "var(--accent)" : "var(--muted)" }}>
            <CheckSquareIcon on={zen} size={20} />
          </span>
        </button>
        <div className="mt-3 flex flex-wrap gap-2">
          {AMBIENT.map((a) => (
            <button
              key={a.id}
              onClick={() => (ambient.playing === a.id ? ambient.stop() : ambient.play(a.id))}
              className="press spring flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold"
              style={{
                background: ambient.playing === a.id ? "var(--accent)" : "var(--field)",
                color: ambient.playing === a.id ? "#fff" : "var(--text)",
              }}
            >
              <a.Icon size={14} />
              {a.label}
            </button>
          ))}
          {ambient.playing ? (
            <Btn small tone="ghost" onClick={ambient.stop}>
              Stop
            </Btn>
          ) : null}
        </div>
        <p className="mt-2 text-[12px]" style={{ color: "var(--muted)" }}>
          Ambient white-noise generator built with the Web Audio API. Signed in as {me.name}.
        </p>
      </Card>
    </div>
  );
}
