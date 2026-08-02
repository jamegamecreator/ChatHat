"use client";

import { useEffect, useRef, useState } from "react";

function playAlarm() {
  try {
    const AudioCtor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return () => {};
    const ctx = new AudioCtor();
    const master = ctx.createGain();
    master.gain.value = 0.14;
    master.connect(ctx.destination);

    // three rising alarm blips (0s, 1s, 2s) then a deep ominous drop at 3s
    for (let i = 0; i < 3; i += 1) {
      const t = ctx.currentTime + i;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(1500, t + 0.28);
      osc.frequency.exponentialRampToValueAtTime(620, t + 0.55);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.9, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + 0.7);
    }
    const t3 = ctx.currentTime + 3;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sawtooth";
    sub.frequency.setValueAtTime(180, t3);
    sub.frequency.exponentialRampToValueAtTime(40, t3 + 1.6);
    subGain.gain.setValueAtTime(0.0001, t3);
    subGain.gain.exponentialRampToValueAtTime(0.8, t3 + 0.2);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t3 + 2.4);
    sub.connect(subGain).connect(master);
    sub.start(t3);
    sub.stop(t3 + 2.5);

    return () => {
      try {
        void ctx.close();
      } catch {
        /* noop */
      }
    };
  } catch {
    return () => {};
  }
}

/**
 * Strict 4-second Owner arrival sequence:
 * 0-1s WARNING · 1-2s WARNING · 2-3s WARNING · 3-4s 💀 · 4s "Jaber Has Joined" · fade out after 2s.
 */
export default function JaberIntro({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState(0); // 0,1,2 = warnings | 3 = skull | 4 = skull + text | 5 = fading
  const [flashKey, setFlashKey] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const stopAudio = playAlarm();
    const timers = [
      setTimeout(() => {
        setPhase(1);
        setFlashKey(1);
      }, 1000),
      setTimeout(() => {
        setPhase(2);
        setFlashKey(2);
      }, 2000),
      setTimeout(() => setPhase(3), 3000),
      setTimeout(() => setPhase(4), 4000),
      setTimeout(() => setPhase(5), 6000),
      setTimeout(() => doneRef.current(), 6700),
    ];
    return () => {
      timers.forEach(clearTimeout);
      stopAudio();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-black transition-opacity duration-700"
      style={{ opacity: phase === 5 ? 0 : 1 }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            phase < 3
              ? "radial-gradient(70% 50% at 50% 50%, rgba(255,0,0,0.28), rgba(0,0,0,0.95))"
              : "radial-gradient(70% 55% at 50% 45%, rgba(190,0,30,0.4), rgba(0,0,0,0.97))",
          transition: "background 600ms ease",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,.08) 0 1px, transparent 1px 4px)",
        }}
      />

      {phase < 3 ? (
        <h1
          key={flashKey}
          className="warn-text relative select-none text-[13vw] font-black tracking-[0.12em] sm:text-[9vw]"
        >
          WARNING
        </h1>
      ) : (
        <div className="relative flex flex-col items-center">
          <div className="skull select-none text-[26vw] leading-none sm:text-[16vw]">💀</div>
          <div
            className="mt-6 text-center text-[7vw] font-black tracking-tight transition-all duration-700 sm:text-[4vw]"
            style={{
              opacity: phase >= 4 ? 1 : 0,
              transform: phase >= 4 ? "translateY(0)" : "translateY(16px)",
              color: "#ff2b3d",
              textShadow: "0 0 22px rgba(255,0,45,.95), 0 0 70px rgba(255,0,45,.6)",
            }}
          >
            Jaber Has Joined
          </div>
        </div>
      )}
    </div>
  );
}
