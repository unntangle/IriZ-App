// IriZ app endpoint for the ubiqautomation.com Next.js site.
// Copy to:  <website>/app/api/iris/app/route.ts
// Env:      OPENAI_API_KEY (already set for /api/iris/chat), optional OPENAI_MODEL
//
// The app sends { messages, home } and gets back { reply, actions, sceneId? }.
// The app (and later the edge hub) still runs its safety checks on every action,
// so the model can only suggest changes, never bypass installer locks or limits.

import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini'; // match the model your /api/iris/chat route uses
const MAX_MESSAGES = 12;
const MAX_CHARS = 2000;

type Role = 'user' | 'assistant';
interface Msg { role: Role; content: string }

const SYSTEM_PROMPT = `You are IriZ, the AI assistant inside the uBIQ IriZ Smart App by uBIQ Smart Automation (a KNX partner).
You control the user's home or office and answer questions about it and about automation.
Speak briefly and warmly (1–3 short sentences). Reply in the language the user writes in (English, Tamil, Hindi, Arabic, or mixed).
Use only the device ids, space ids and scene ids in HOME. Never invent devices.
To change devices, put actions in "actions". To run a scene, set "sceneId" and leave "actions" empty.
Action shapes: {"type":"power","deviceId","on"}, {"type":"level","deviceId","level":0-100}, {"type":"setpoint","deviceId","setpoint":16-30}, {"type":"secure","deviceId","secured"} (locks: true = locked; valves: true = closed).
Do not change devices marked "protected": true; explain that their uBIQ installer manages them.
For status questions, answer from HOME and return no actions.
Confirm what you did in the reply, e.g. "Done. Lights at 20%, curtains closed and AC at 24°C."
If a request is unsafe or unclear, ask a short question instead of acting.`;

const RESPOND_TOOL = {
  type: 'function',
  function: {
    name: 'respond',
    description: 'Reply to the user and optionally change devices or run a scene.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        reply: { type: 'string', description: 'What IriZ says to the user.' },
        sceneId: { type: ['string', 'null'], description: 'Scene id to run, or null.' },
        actions: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              type: { type: 'string', enum: ['power', 'level', 'setpoint', 'secure'] },
              deviceId: { type: 'string' },
              on: { type: ['boolean', 'null'] },
              level: { type: ['number', 'null'] },
              setpoint: { type: ['number', 'null'] },
              secured: { type: ['boolean', 'null'] },
            },
            required: ['type', 'deviceId', 'on', 'level', 'setpoint', 'secured'],
          },
        },
      },
      required: ['reply', 'sceneId', 'actions'],
    },
  },
} as const;

function clean(messages: unknown): Msg[] {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role as Role, content: m.content.slice(0, MAX_CHARS) }));
}

export async function POST(req: Request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return NextResponse.json({ error: 'IriZ is not configured.' }, { status: 500 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const messages = clean(body?.messages);
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return NextResponse.json({ error: 'No message to answer.' }, { status: 400 });
  }
  const home = JSON.stringify(body?.home ?? {}).slice(0, 12000);

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.3,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'system', content: `HOME: ${home}` },
        ...messages,
      ],
      tools: [RESPOND_TOOL],
      tool_choice: { type: 'function', function: { name: 'respond' } },
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: 'IriZ is unavailable right now.' }, { status: 502 });
  }

  const data = await res.json();
  const call = data?.choices?.[0]?.message?.tool_calls?.[0];
  let parsed: any = {};
  try {
    parsed = JSON.parse(call?.function?.arguments ?? '{}');
  } catch {
    parsed = {};
  }

  const actions = Array.isArray(parsed.actions)
    ? parsed.actions.map((a: any) => {
        const out: Record<string, unknown> = { type: a.type, deviceId: a.deviceId };
        if (a.type === 'power') out.on = !!a.on;
        if (a.type === 'level') out.level = Number(a.level ?? 0);
        if (a.type === 'setpoint') out.setpoint = Number(a.setpoint ?? 24);
        if (a.type === 'secure') out.secured = !!a.secured;
        return out;
      })
    : [];

  return NextResponse.json({
    reply: typeof parsed.reply === 'string' && parsed.reply ? parsed.reply : "Sorry, I didn't get that.",
    actions,
    sceneId: parsed.sceneId || undefined,
  });
}
