import type { ChatMessage, DeviceAction } from '@/data/types';
import type { IrizClient, IrizContext, IrizReply } from './iriz';

// Talks to the IriZ brain on ubiqautomation.com (OpenAI runs on the server; the API key never ships in the app).
//
// 1. /api/iris/app  — app endpoint: knows the home and can return device actions (see server/iris-app-route.ts).
// 2. /api/iris/chat — the website's existing endpoint: general answers, no device control.
// The app tries 1 and falls back to 2 until 1 is deployed.

export const IRIZ_API_URL = process.env.EXPO_PUBLIC_IRIZ_API_URL ?? 'https://www.ubiqautomation.com';

const TIMEOUT_MS = 9000; // then the phone's own engine answers

let appEndpointAvailable: boolean | undefined; // cached after the first call

async function postJson(path: string, body: unknown): Promise<{ status: number; data: any }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${IRIZ_API_URL}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

function toOpenAiHistory(history: ChatMessage[], text: string) {
  const past = history
    .filter((m) => m.id !== 'w1') // skip the welcome message
    .slice(-10)
    .map((m) => ({ role: m.from === 'user' ? 'user' : 'assistant', content: m.text }));
  return [...past, { role: 'user', content: text }];
}

/** Compact home description sent to the app endpoint so the model can act on real device ids. */
function homeSummary(ctx: IrizContext) {
  return {
    spaces: ctx.spaces.map((s) => ({ id: s.id, name: s.name })),
    devices: ctx.devices.map((d) => ({
      id: d.id,
      name: d.name,
      space: d.spaceId,
      kind: d.kind,
      on: d.on,
      level: d.level,
      setpoint: d.setpoint,
      secured: d.secured,
      online: d.online,
      protected: d.protected ?? false,
    })),
    scenes: ctx.scenes.map((s) => ({ id: s.id, name: s.name, description: s.description })),
    currency: ctx.currency,
    energy: ctx.features?.energy && {
      todayKwh: ctx.features.energy.todayKwh,
      todayCost: ctx.features.energy.todayCost,
      monthCost: ctx.features.energy.monthCost,
      monthForecast: ctx.features.energy.monthForecast,
      savedThisMonth: ctx.features.energy.savedThisMonth,
      tip: ctx.features.energy.tip,
    },
    essentials: ctx.features?.essentials,
    care: ctx.features?.care && {
      name: ctx.features.care.name,
      status: ctx.features.care.status,
      lastSeen: ctx.features.care.lastSeen,
      today: ctx.features.care.timeline,
    },
  };
}

const VALID_TYPES = new Set(['power', 'level', 'setpoint', 'secure']);

function sanitizeActions(raw: unknown, ctx: IrizContext): DeviceAction[] {
  if (!Array.isArray(raw)) return [];
  const ids = new Set(ctx.devices.map((d) => d.id));
  const actions = raw.filter(
    (a): a is DeviceAction =>
      a && typeof a === 'object' && VALID_TYPES.has((a as any).type) && ids.has((a as any).deviceId),
  );
  // Setting a temperature or a brightness means the device should be on.
  const powered = new Set(actions.filter((a) => a.type === 'power').map((a) => a.deviceId));
  const extra: DeviceAction[] = [];
  for (const a of actions) {
    const d = ctx.devices.find((x) => x.id === a.deviceId);
    const wantsOn = a.type === 'setpoint' || (a.type === 'level' && d?.kind === 'dimmer' && (a as any).level > 0);
    if (wantsOn && !powered.has(a.deviceId) && d && !d.on) {
      extra.push({ type: 'power', deviceId: a.deviceId, on: true } as DeviceAction);
      powered.add(a.deviceId);
    }
  }
  return [...extra, ...actions];
}

export class CloudIrizClient implements IrizClient {
  async ask(text: string, ctx: IrizContext, history: ChatMessage[] = []): Promise<IrizReply> {
    const messages = toOpenAiHistory(history, text);

    try {
      if (appEndpointAvailable !== false) {
        const { status, data } = await postJson('/api/iris/app', { messages, home: homeSummary(ctx) });
        if (status === 404 || status === 405) {
          appEndpointAvailable = false;
        } else if (status >= 200 && status < 300 && typeof data.reply === 'string') {
          appEndpointAvailable = true;
          const scene = typeof data.sceneId === 'string' ? ctx.scenes.find((s) => s.id === data.sceneId) : undefined;
          const actions = sanitizeActions(data.actions, ctx);
          return {
            text: data.reply,
            actions: actions.length ? actions : scene?.actions ?? [],
            sceneId: scene?.id,
            understood: true,
          };
        }
      }

      const { status, data } = await postJson('/api/iris/chat', { messages });
      if (status >= 200 && status < 300 && typeof data.reply === 'string') {
        return { text: data.reply, actions: [], understood: true };
      }
      return { text: data.error || 'IriZ is unavailable right now. Please try again.', actions: [], understood: false };
    } catch {
      return {
        text: "I can't reach the IriZ cloud right now. Home controls still work: try “Goodnight” or “Lights off in the study”.",
        actions: [],
        understood: false,
      };
    }
  }
}
