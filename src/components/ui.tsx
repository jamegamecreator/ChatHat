"use client";

import { useEffect, type ReactNode } from "react";

export function Sheet({
  open,
  onClose,
  title,
  children,
  maxHeight = "86vh",
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxHeight?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 animate-fade bg-black/35 backdrop-blur-[3px]"
      />
      <div
        className="animate-sheet glass-strong relative w-full max-w-lg overflow-hidden rounded-t-[28px] shadow-2xl sm:rounded-[28px]"
        style={{ maxHeight }}
      >
        <div className="flex flex-col" style={{ maxHeight }}>
          <div className="flex shrink-0 flex-col items-center pt-2.5">
            <div className="h-1.5 w-10 rounded-full" style={{ background: "var(--muted)", opacity: 0.4 }} />
          </div>
          {title ? (
            <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-3">
              <h2 className="text-[19px] font-bold tracking-tight">{title}</h2>
              <button
                onClick={onClose}
                className="press spring rounded-full px-3 py-1 text-[13px] font-semibold"
                style={{ background: "var(--field)", color: "var(--accent)" }}
              >
                Done
              </button>
            </div>
          ) : null}
          <div className="no-scrollbar overflow-y-auto px-5 pb-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Row({
  label,
  sub,
  right,
  onClick,
  active,
}: {
  label: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className="press spring flex w-full items-center justify-between gap-3 rounded-[18px] px-3.5 py-3 text-left"
      style={{
        background: active ? "color-mix(in srgb, var(--accent) 14%, transparent)" : "var(--field)",
        border: "1px solid var(--border)",
      }}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{label}</span>
        {sub ? (
          <span className="block truncate text-[12.5px]" style={{ color: "var(--muted)" }}>
            {sub}
          </span>
        ) : null}
      </span>
      {right}
    </button>
  );
}

export function Btn({
  children,
  onClick,
  tone = "accent",
  full,
  disabled,
  small,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "accent" | "ghost" | "danger" | "gold";
  full?: boolean;
  disabled?: boolean;
  small?: boolean;
  type?: "button" | "submit";
}) {
  const styles: Record<string, React.CSSProperties> = {
    accent: { background: "var(--accent)", color: "#fff" },
    gold: { background: "linear-gradient(180deg,#fbbf24,#f59e0b)", color: "#2b1a00" },
    danger: { background: "linear-gradient(180deg,#ff453a,#d70015)", color: "#fff" },
    ghost: { background: "var(--field)", color: "var(--text)", border: "1px solid var(--border)" },
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`press spring rounded-full font-semibold disabled:opacity-40 ${
        small ? "px-3.5 py-1.5 text-[13px]" : "px-5 py-3 text-[15px]"
      } ${full ? "w-full" : ""}`}
      style={styles[tone]}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`glass rounded-[24px] p-4 shadow-sm ${className}`}>{children}</div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="px-1 pb-2 pt-4 text-[12px] font-bold uppercase tracking-[0.08em]" style={{ color: "var(--muted)" }}>
      {children}
    </h3>
  );
}
