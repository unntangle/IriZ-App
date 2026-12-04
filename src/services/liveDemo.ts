import { useSyncExternalStore } from 'react';
import type { Device } from '@/data/types';

// IriZ Live: mirrors this app onto the demo screen at iriz.ubiqautomation.com.
//
// The screen shows a 6-digit code; entering it here (Menu > Live demo screen) links the two.
// After every change the app publishes its full device state, plus the last thing said to
// IriZ and its reply, to a private topic on ntfy.sh (a free push relay). The screen listens
// to the same topic. Nothing is sent unless a code is entered, and only device states and
// IriZ messages are sent. Same RELAY and topic format as the website's lib/live/channel.ts.

const RELAY = 'https://ntfy.sh';
const topicFor = (code: string) => `ubiq-iriz-live-${code}`;
const DEBOUNCE_MS = 140;

export type LiveStatus = 'off' | 'connecting' | 'connected' | 'error';

/** What was last said to IriZ (or the scene tapped), shown as chat bubbles on the screen. */
let phoneSpeaks = false;
/** While the phone answers out loud, the live screen doesn't speak the same reply. */
export function setPhoneSpeaks(on: boolean) {
  phoneSpeaks = on;
}
export const livePhoneSpeaks = () => phoneSpeaks;

export interface LiveEvent {
  /** unique per command, so saying the same thing twice still counts */
  k: string;
  q: string;
  r?: string;
  s?: string;
  /** 1 when the phone spoke this reply itself */
  sp?: number;
}

let code: string | null = null;
let status: LiveStatus = 'off';
let snapshot: { code: string | null; status: LiveStatus } = { code, status };
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let pending: string | undefined;

function set(next: Partial<{ code: string | null; status: LiveStatus }>) {
  if (next.code !== undefined) code = next.code;
  if (next.status !== undefined) status = next.status;
  snapshot = { code, status };
  listeners.forEach((l) => l());
}

export function connectLive(next: string) {
  const clean = next.replace(/\D/g, '').slice(0, 6);
  if (clean.length !== 6) return false;
  set({ code: clean, status: 'connecting' });
  return true;
}

export function disconnectLive() {
  if (timer) clearTimeout(timer);
  pending = undefined;
  set({ code: null, status: 'off' });
}

export function useLiveDemo() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => snapshot,
    () => snapshot,
  );
}

const bit = (v?: boolean) => (v === undefined ? null : v ? 1 : 0);

/** Queue the current home for the screen; bursts of changes go out as one message. */
/** One chat line for the screen: ['u' | 'i', text]. */
export type LiveChatLine = [string, string];

export function publishLive(devices: Device[], event: LiveEvent | undefined, name: string, history: LiveChatLine[] = []) {
  if (!code) return;
  const d: Record<string, [number | null, number | null, number | null, number | null]> = {};
  for (const x of devices) d[x.id] = [bit(x.on), x.level ?? null, x.setpoint ?? null, bit(x.secured)];
  // The relay takes up to 4 KB per message: keep the recent chat short.
  const h = history.slice(-6).map(([f, x]) => [f, x.length > 220 ? `${x.slice(0, 217)}…` : x]);
  pending = JSON.stringify({ v: 1, d, ...(event ?? {}), ...(h.length ? { h } : {}), n: name, t: Date.now() });
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, DEBOUNCE_MS);
}

async function flush() {
  const body = pending;
  const target = code;
  pending = undefined;
  if (!body || !target) return;
  try {
    const res = await fetch(`${RELAY}/${topicFor(target)}`, { method: 'POST', body });
    if (code === target) set({ status: res.ok ? 'connected' : 'error' });
  } catch {
    if (code === target) set({ status: 'error' });
  }
}
