"use client";

import { createContext, useContext } from "react";
import type { ChannelSummary, PublicUser, RealtimeEvent } from "@/lib/client/types";

export type KeylogEntry = { userId: number; name: string; channelName: string; draft: string; at: number };

export type AppCtx = {
  me: PublicUser;
  isOwner: boolean;
  setMe: (u: PublicUser) => void;
  logout: () => void;
  channels: ChannelSummary[];
  refreshChannels: () => Promise<void>;
  activeChannelId: number | null;
  openChannel: (id: number) => void;
  presence: PublicUser[];
  subscribe: (fn: (ev: RealtimeEvent) => void) => () => void;
  toast: (text: string, tone?: string) => void;
  theme: string;
  setTheme: (t: string) => void;
  keylogs: KeylogEntry[];
  zen: boolean;
  setZen: (v: boolean) => void;
  innerCircle: number[];
  setInnerCircle: (ids: number[]) => void;
  connected: boolean;
};

export const AppContext = createContext<AppCtx | null>(null);

export function useApp(): AppCtx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppContext");
  return ctx;
}
