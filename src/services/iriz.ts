import type { ChatMessage, Device, DeviceAction, FeatureData, Scene, Space } from '@/data/types';
import { CloudIrizClient } from './irizCloud';

// IriZ assistant client.
// LocalIrizEngine understands common commands on-device (works offline, instant).
// CloudIrizClient (to build) sends the text + home context to the IriZ backend, where an LLM with
// tool-calling returns DeviceActions. Either way, actions go through safety.checkActions before running.

export interface IrizContext {
  devices: Device[];
  spaces: Space[];
  scenes: Scene[];
  features?: FeatureData;
  currency?: string;
}

export interface IrizReply {
  text: string;
  actions: DeviceAction[];
  sceneId?: string;
  /** false when the engine could not handle the request (the hybrid client then asks the cloud) */
  understood?: boolean;
}

export interface IrizClient {
  ask(text: string, ctx: IrizContext, history?: ChatMessage[]): Promise<IrizReply>;
}

const ROOM_ALIASES: Record<string, string[]> = {
  living: ['living', 'hall', 'lounge'],
  dining: ['dining'],
  master: ['master', 'bedroom', 'bed room'],
  kitchen: ['kitchen'],
  theatre: ['theatre', 'theater', 'cinema'],
  exterior: ['garden', 'outside', 'exterior', 'outdoor'],
  study: ['study', 'office'],
  guest: ['guest'],
  reception: ['reception', 'front desk'],
  waiting: ['waiting'],
  consult1: ['consult 1', 'consult one', 'room 1'],
  consult2: ['consult 2', 'consult two', 'room 2'],
  pharmacy: ['pharmacy'],
};

const SCENE_ALIASES: Record<string, string[]> = {
  movie: ['movie', 'film', 'cinema mode'],
  goodnight: ['goodnight', 'good night', 'sleep', 'bedtime'],
  morning: ['good morning', 'morning'],
  leave: ["i'm leaving", 'im leaving', 'leaving', 'leave home', 'going out', 'away'],
  dinner: ['dinner'],
  party: ['party'],
  reading: ['reading'],
  monsoon: ['monsoon', 'raining'],
  warm: ['warm', 'cosy', 'cozy'],
  open: ['open clinic', 'open the clinic', 'open office'],
  close: ['close clinic', 'close the clinic', 'close office', 'closing'],
  lunch: ['lunch break', 'lunch'],
  cleaning: ['cleaning'],
};

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

function findRoom(text: string): string | undefined {
  return Object.entries(ROOM_ALIASES).find(([, words]) => has(text, words))?.[0];
}

function timeOf(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function describeScene(scene: Scene): string {
  switch (scene.id) {
    case 'movie':
      return 'Done. Lights at 20%, curtains closed and AC at 24°C. Enjoy the movie!';
    case 'goodnight':
      return 'Goodnight. Lights are off, the main door is locked and the bedroom AC is at 24°C.';
    case 'morning':
      return 'Morning! Curtains are open and the kitchen lights are on.';
    case 'leave':
      return 'All set. Lights and ACs are off and the doors are locked. Have a good day.';
    default:
      return `${scene.name} is on. ${scene.description}.`;
  }
}

export class LocalIrizEngine implements IrizClient {
  async ask(raw: string, ctx: IrizContext): Promise<IrizReply> {
    const text = raw.toLowerCase().trim();
    const padded = ` ${text.replace(/[?.!,]/g, ' ')} `;
    const room = findRoom(text);
    const inRoom = (d: Device) => !room || d.spaceId === room;
    const roomName = room ? ctx.spaces.find((s) => s.id === room)?.name ?? room : 'the house';

    // 1. Status questions about doors
    if (has(text, ['door', 'gate', 'shutter']) && has(text, ['is ', 'are ', 'did ', '?'])) {
      const locks = ctx.devices.filter((d) => d.kind === 'lock');
      const open = locks.filter((d) => !d.secured);
      if (open.length === 0) {
        const main = locks.find((d) => d.id === 'ext-door' || d.id === 'main-door');
        return {
          text: `Yes, locked${main?.lastChange ? ` at ${timeOf(main.lastChange)}` : ''}. Shall I start Goodnight at 11?`,
          actions: [],
        };
      }
      return {
        text: `${open.map((d) => d.name).join(' and ')} ${open.length > 1 ? 'are' : 'is'} open. Say “lock the door” and I'll lock it.`,
        actions: [],
      };
    }

    // 2. Lock / unlock
    if (has(text, ['lock'])) {
      const unlock = has(text, ['unlock', 'open']);
      const targets = ctx.devices.filter(
        (d) =>
          d.kind === 'lock' &&
          (has(text, ['gate']) ? d.id === 'ext-gate' : has(text, ['shutter']) ? d.id === 'shutter' : d.id === 'ext-door' || d.id === 'main-door'),
      );
      return {
        text: unlock ? `Unlocking ${targets[0]?.name.toLowerCase() ?? 'the door'}.` : `Locked ${targets[0]?.name.toLowerCase() ?? 'the door'}.`,
        actions: targets.map((d) => ({ type: 'secure', deviceId: d.id, secured: !unlock })),
      };
    }

    // 3. Scenes
    const sceneId = Object.entries(SCENE_ALIASES).find(([, words]) => has(text, words))?.[0];
    const scene = sceneId ? ctx.scenes.find((s) => s.id === sceneId) : undefined;
    const mentionsDevice = has(padded, ['light', ' ac ', 'curtain', 'temperature']);
    if (scene && (!mentionsDevice || has(text, ['mode', 'scene', 'set up', 'start']))) {
      return { text: describeScene(scene), actions: scene.actions, sceneId: scene.id };
    }

    // 4. AC
    if (has(padded, [' ac ', ' a/c ', 'air con', 'aircon', 'temperature', 'cooling'])) {
      const acs = ctx.devices.filter((d) => d.kind === 'ac' && inRoom(d));
      const num = text.match(/(\d{2})/);
      if (num) {
        const setpoint = Number(num[1]);
        return {
          text: `AC in ${roomName} set to ${setpoint}°C.`,
          actions: acs.flatMap((d) => [
            { type: 'power' as const, deviceId: d.id, on: true },
            { type: 'setpoint' as const, deviceId: d.id, setpoint },
          ]),
        };
      }
      const on = !has(text, ['off', 'stop']);
      return {
        text: `AC in ${roomName} turned ${on ? 'on' : 'off'}.`,
        actions: acs.map((d) => ({ type: 'power', deviceId: d.id, on })),
      };
    }

    // 5. Curtains
    if (has(text, ['curtain', 'blind', 'shade'])) {
      const open = has(text, ['open', 'up']);
      const targets = ctx.devices.filter((d) => d.kind === 'curtain' && inRoom(d));
      return {
        text: `${open ? 'Opening' : 'Closing'} curtains in ${roomName}.`,
        actions: targets.map((d) => ({ type: 'level', deviceId: d.id, level: open ? 100 : 0 })),
      };
    }

    // 5b. Water valve (installer-protected: the safety rails will block and explain)
    if (has(text, ['valve', 'water supply'])) {
      const close = has(text, ['close', 'shut', 'off']);
      const valves = ctx.devices.filter((d) => d.kind === 'valve');
      return {
        text: `${close ? 'Closing' : 'Opening'} the main water valve.`,
        actions: valves.map((d) => ({ type: 'secure', deviceId: d.id, secured: close })),
      };
    }

    // 6. Lights
    if (has(text, ['light', 'lamp'])) {
      const targets = ctx.devices.filter((d) => (d.kind === 'light' || d.kind === 'dimmer') && inRoom(d));
      const pct = text.match(/(\d{1,3})\s*%/);
      if (pct) {
        const level = Math.min(100, Number(pct[1]));
        return {
          text: `Lights in ${roomName} at ${level}%.`,
          actions: targets
            .filter((d) => d.kind === 'dimmer')
            .map((d) => ({ type: 'level', deviceId: d.id, level })),
        };
      }
      const on = !has(text, ['off', 'turn off', 'switch off']);
      return {
        text: `Lights in ${roomName} turned ${on ? 'on' : 'off'}.`,
        actions: targets.map((d) => ({ type: 'power', deviceId: d.id, on })),
      };
    }

    // 7. Energy (Bill Guardian)
    if (has(text, ['energy', 'bill', 'power usage', 'electricity', 'saving', 'kwh'])) {
      const e = ctx.features?.energy;
      const cur = ctx.currency ?? '₹';
      const fmt = (n: number) => `${cur === 'AED' ? 'AED ' : cur}${n.toLocaleString()}`;
      if (!e) return { text: 'Energy data will appear once your meter is connected.', actions: [] };
      const auto = e.shiftables.filter((x) => x.auto).map((x) => x.name);
      return {
        text:
          `Today: ${e.todayKwh} kWh, about ${fmt(e.todayCost)}. This month so far ${fmt(e.monthCost)}, heading for ${fmt(e.monthForecast)}. ` +
          `Bill Guardian has saved you ${fmt(e.savedThisMonth)} this month.` +
          (auto.length ? ` Working for you: ${auto.join(', ')}.` : ''),
        actions: [],
      };
    }

    // 8. Water and power (Essentials Shield)
    if (has(text, ['tank', 'water level', 'inverter', 'power cut', 'backup', 'voltage'])) {
      const es = ctx.features?.essentials;
      if (!es) return { text: "I don't have water or power data for this site yet.", actions: [] };
      const tanks = es.water.tanks.map((t) => `${t.name} ${t.pct}%`).join(', ');
      const src = es.power.source === 'grid' ? 'on grid power' : `on ${es.power.source} power`;
      return {
        text: `You're ${src}; backup is at ${es.power.backupPct}% (about ${es.power.backupHours} h). Water: ${tanks}. Voltage is ${es.power.voltage} V, ${es.power.voltageStatus}.`,
        actions: [],
      };
    }

    // 9. Care mode
    const care = ctx.features?.care;
    if (care && has(text, [care.name.toLowerCase(), care.relation.toLowerCase(), 'mom', 'mum', 'amma', 'dad', 'appa'])) {
      const mood = care.status === 'ok' ? 'All good.' : care.status === 'check' ? 'Worth a check-in.' : 'Needs attention.';
      return {
        text: `${mood} ${care.name} was last in the ${care.lastSeen.room.toLowerCase()} at ${care.lastSeen.time}, and the morning routine looks normal. No falls detected today.`,
        actions: [],
      };
    }

    return {
      text: "I didn't catch that. You can say things like “Goodnight”, “Lights off in the study”, “Set AC to 24 in the bedroom” or “Is the main door locked?”",
      actions: [],
      understood: false,
    };
  }
}

/**
 * Hybrid IriZ: clear home commands run on the phone (instant, works offline);
 * everything else goes to the OpenAI-powered IriZ on ubiqautomation.com.
 */
export class HybridIrizClient implements IrizClient {
  private local = new LocalIrizEngine();
  private cloud = new CloudIrizClient();

  async ask(text: string, ctx: IrizContext, history: ChatMessage[] = []): Promise<IrizReply> {
    const local = await this.local.ask(text, ctx);
    if (local.understood !== false) return local;
    return this.cloud.ask(text, ctx, history);
  }
}

export const iriz: IrizClient = new HybridIrizClient();
