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

export type LiveStatus = 'off' | 'checking' | 'connected' | 'notfound' | 'error';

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

const VERIFY_MS = 8000;
let attempt = 0;

/** Is a demo screen really showing this code? Ask it, and wait for its answer on the relay. */
async function screenAnswers(target: string): Promise<'yes' | 'no' | 'offline'> {
  const nonce = Math.random().toString(36).slice(2, 10);
  const since = Math.floor(Date.now() / 1000) - 2;
  try {
    const res = await fetch(`${RELAY}/${topicFor(target)}`, { method: 'POST', body: JSON.stringify({ v: 1, ping: nonce }) });
    if (!res.ok) return 'offline';
  } catch {
    return 'offline';
  }
  const until = Date.now() + VERIFY_MS;
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, 900));
    try {
      const res = await fetch(`${RELAY}/${topicFor(target)}/json?poll=1&since=${since}`);
      const text = await res.text();
      for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        try {
          const outer = JSON.parse(line);
          const msg = outer?.message ? JSON.parse(outer.message) : null;
          if (msg?.pong === nonce) return 'yes';
        } catch {
          /* not ours */
        }
      }
    } catch {
      /* keep trying until the time is up */
    }
  }
  return 'no';
}

export type ConnectResult = 'connected' | 'notfound' | 'error' | 'invalid';

/** Links to the screen only if a screen is actually showing this code. */
export async function connectLive(next: string): Promise<ConnectResult> {
  const clean = next.replace(/\D/g, '').slice(0, 6);
  if (clean.length !== 6) return 'invalid';
  const mine = ++attempt;
  if (timer) clearTimeout(timer);
  set({ code: clean, status: 'checking' });
  const answer = await screenAnswers(clean);
  if (mine !== attempt || code !== clean) return 'error'; // replaced or cancelled meanwhile
  if (answer === 'yes') {
    set({ status: 'connected' });
    void flush(); // show the current home straight away
    return 'connected';
  }
  set({ code: null, status: answer === 'no' ? 'notfound' : 'error' });
  pending = undefined;
  return answer === 'no' ? 'notfound' : 'error';
}

export function disconnectLive() {
  attempt++;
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

/** What the phone's voice is doing, for the live screen's listening glow. */
export type LiveVoice = 'idle' | 'listening' | 'thinking';
let lastVoice: LiveVoice = 'idle';
export function publishVoice(vs: LiveVoice) {
  if (vs === lastVoice) return;
  lastVoice = vs;
  if (!code || status !== 'connected') return;
  fetch(`${RELAY}/${topicFor(code)}`, { method: 'POST', body: JSON.stringify({ v: 1, d: {}, vs, t: Date.now() }) }).catch(() => {});
}

async function flush() {
  if (status !== 'connected') return; // keep it until the screen has answered
  const body = pending;
  const target = code;
  pending = undefined;
  if (!body || !target) return;
  try {
    const res = await fetch(`${RELAY}/${topicFor(target)}`, { method: 'POST', body });
    if (code === target && !res.ok) set({ status: 'error' });
  } catch {
    if (code === target) set({ status: 'error' });
  }
}
