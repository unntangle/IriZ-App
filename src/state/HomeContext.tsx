import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { Platform } from 'react-native';
import type {
  CareProfile,
  ChatMessage,
  Device,
  DeviceAction,
  FeatureData,
  HomeAlert,
  Member,
  Scene,
  Site,
  Space,
  SystemInfo,
} from '@/data/types';
import { welcomeMessages } from '@/data/mock';
import { homeApi, type HomeSnapshot } from '@/services/homeApi';
import { applyActions, checkActions } from '@/services/safety';
import { livePhoneSpeaks, publishLive, useLiveDemo, type LiveEvent } from '@/services/liveDemo';
import { iriz } from '@/services/iriz';

interface State {
  ready: boolean;
  signedIn: boolean;
  sites: Site[];
  siteId: string;
  spaces: Space[];
  devices: Device[];
  scenes: Scene[];
  alerts: HomeAlert[];
  system: SystemInfo | null;
  features: FeatureData | null;
  activeSceneId?: string;
  messages: ChatMessage[];
  irizThinking: boolean;
  toast?: { id: number; text: string };
}

type Action =
  | { type: 'sites'; sites: Site[] }
  | { type: 'loaded'; siteId: string; snap: HomeSnapshot }
  | { type: 'signedIn' }
  | { type: 'signedOut' }
  | { type: 'apply'; actions: DeviceAction[]; sceneId?: string }
  | { type: 'message'; message: ChatMessage }
  | { type: 'thinking'; value: boolean }
  | { type: 'resolveAlert'; id: string }
  | { type: 'features'; update: (f: FeatureData) => FeatureData }
  | { type: 'toast'; text?: string };

const initial: State = {
  ready: false,
  signedIn: false,
  sites: [],
  siteId: 'home',
  spaces: [],
  devices: [],
  scenes: [],
  alerts: [],
  system: null,
  features: null,
  messages: welcomeMessages,
  irizThinking: false,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'sites':
      return { ...state, sites: action.sites };
    case 'loaded':
      return {
        ...state,
        ready: true,
        siteId: action.siteId,
        spaces: action.snap.spaces,
        devices: action.snap.devices,
        scenes: action.snap.scenes,
        alerts: action.snap.alerts,
        system: action.snap.system,
        features: action.snap.features,
        activeSceneId: state.siteId === action.siteId ? state.activeSceneId : undefined,
        messages: state.siteId === action.siteId ? state.messages : welcomeMessages,
      };
    case 'signedIn':
      return { ...state, signedIn: true };
    case 'signedOut':
      return { ...state, signedIn: false };
    case 'apply':
      return {
        ...state,
        devices: applyActions(state.devices, action.actions),
        activeSceneId: action.sceneId ?? state.activeSceneId,
      };
    case 'message':
      return { ...state, messages: [...state.messages, action.message] };
    case 'thinking':
      return { ...state, irizThinking: action.value };
    case 'resolveAlert':
      return { ...state, alerts: state.alerts.map((a) => (a.id === action.id ? { ...a, resolved: true } : a)) };
    case 'features':
      return state.features ? { ...state, features: action.update(state.features) } : state;
    case 'toast':
      return { ...state, toast: action.text ? { id: Date.now(), text: action.text } : undefined };
  }
}

interface HomeContextValue extends State {
  site: Site | undefined;
  currency: string;
  signIn: () => void;
  signOut: () => void;
  switchSite: (siteId: string) => Promise<void>;
  /** Runs actions through the safety rails; returns reasons for anything blocked. */
  run: (actions: DeviceAction[], opts?: { sceneId?: string; toast?: string }) => Promise<string[]>;
  runScene: (sceneId: string) => Promise<void>;
  /** Ask IriZ; resolves with IriZ's reply (spoken aloud for voice commands). */
  askIriz: (text: string) => Promise<string | undefined>;
  fixAlert: (alert: HomeAlert) => Promise<void>;
  showToast: (text?: string) => void;
  devicesIn: (spaceId: string) => Device[];
  // Signature features
  toggleShift: (id: string) => void;
  setCareSettings: (patch: Partial<CareProfile['settings']>) => void;
  togglePump: () => void;
  resolveRequest: (id: string) => void;
  addMember: (member: Omit<Member, 'id'>) => void;
  removeMember: (id: string) => void;
}

const HomeContext = createContext<HomeContextValue | null>(null);

let msgSeq = 0;
const newId = (p = 'm') => `${p}${Date.now()}-${msgSeq++}`;

export function HomeProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);

  useEffect(() => {
    homeApi.getSites().then((sites) => dispatch({ type: 'sites', sites }));
    homeApi.getSnapshot('home').then((snap) => dispatch({ type: 'loaded', siteId: 'home', snap }));
  }, []);

  useEffect(() => {
    if (!state.toast) return;
    const t = setTimeout(() => dispatch({ type: 'toast' }), 2400);
    return () => clearTimeout(t);
  }, [state.toast]);

  const showToast = useCallback((text?: string) => dispatch({ type: 'toast', text }), []);

  // IriZ Live: mirror the home onto the demo screen when one is linked (Menu > Live demo screen).
  const live = useLiveDemo();
  const liveEvent = useRef<LiveEvent | undefined>(undefined);
  const owner = state.features?.members?.find((m) => m.role === 'owner');
  const liveName = `${owner?.name?.split(' ')[0] ?? 'IriZ'}'s ${Platform.OS === 'ios' ? 'iPhone' : 'phone'}`;
  useEffect(() => {
    liveEvent.current = undefined; // a newly linked screen starts clean, without the last command
  }, [live.code]);
  useEffect(() => {
    if (!live.code) return;
    // the screen shows the same conversation as the IriZ tab (welcome message left out)
    const history = state.messages
      .filter((m) => !m.id.startsWith('w'))
      .map((m): [string, string] => [m.from === 'user' ? 'u' : 'i', m.text]);
    publishLive(state.devices, liveEvent.current, liveName, history);
  }, [live.code, state.devices, state.messages, liveName]);

  const switchSite = useCallback(async (siteId: string) => {
    const snap = await homeApi.getSnapshot(siteId);
    dispatch({ type: 'loaded', siteId, snap });
  }, []);

  const run = useCallback(
    async (actions: DeviceAction[], opts?: { sceneId?: string; toast?: string }) => {
      const { allowed, blocked } = checkActions(actions, state.devices);
      if (allowed.length) {
        dispatch({ type: 'apply', actions: allowed, sceneId: opts?.sceneId }); // optimistic
        await homeApi.sendActions(allowed);
      }
      const reasons = blocked.map((b) => b.reason);
      if (opts?.toast) showToast(reasons.length ? `${opts.toast} · ${reasons[0]}` : opts.toast);
      return reasons;
    },
    [state.devices, showToast],
  );

  const runScene = useCallback(
    async (sceneId: string) => {
      const scene = state.scenes.find((s) => s.id === sceneId);
      if (!scene) return;
      liveEvent.current = { k: newId('s'), q: scene.name, r: `${scene.name} is on. ${scene.description}.`, s: scene.id };
      await run(scene.actions, { sceneId, toast: `${scene.name} is on` });
    },
    [state.scenes, run],
  );

  const site = state.sites.find((s) => s.id === state.siteId);
  const currency = site?.currency ?? '₹';

  const askIriz = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return undefined;
      dispatch({ type: 'message', message: { id: newId(), from: 'user', text: trimmed, at: Date.now() } });
      dispatch({ type: 'thinking', value: true });
      try {
        const reply = await iriz.ask(
          trimmed,
          {
            devices: state.devices,
            spaces: state.spaces,
            scenes: state.scenes,
            features: state.features ?? undefined,
            currency,
          },
          state.messages,
        );
        const blocked = reply.actions.length ? await run(reply.actions, { sceneId: reply.sceneId }) : [];
        const replyText = blocked.length
          ? `${reply.text}\n\nI couldn't change everything: ${blocked.join('; ')}.`
          : reply.text;
        liveEvent.current = { k: newId('q'), q: trimmed, r: replyText, s: reply.sceneId, ...(livePhoneSpeaks() ? { sp: 1 } : {}) };
        dispatch({ type: 'message', message: { id: newId(), from: 'iriz', text: replyText, at: Date.now() } });
        return replyText;
      } finally {
        dispatch({ type: 'thinking', value: false });
      }
    },
    [state.devices, state.spaces, state.scenes, state.features, state.messages, currency, run],
  );

  const fixAlert = useCallback(
    async (alert: HomeAlert) => {
      if (!alert.fix) return;
      const blocked = await run([alert.fix.action], { toast: `${alert.title}: done` });
      if (!blocked.length) dispatch({ type: 'resolveAlert', id: alert.id });
    },
    [run],
  );

  const devicesIn = useCallback(
    (spaceId: string) =>
      spaceId === 'lighting'
        ? state.devices.filter((d) => d.kind === 'light' || d.kind === 'dimmer')
        : state.devices.filter((d) => d.spaceId === spaceId),
    [state.devices],
  );

  const updateFeatures = (update: (f: FeatureData) => FeatureData) => dispatch({ type: 'features', update });

  const value = useMemo<HomeContextValue>(
    () => ({
      ...state,
      site,
      currency,
      signIn: () => dispatch({ type: 'signedIn' }),
      signOut: () => dispatch({ type: 'signedOut' }),
      switchSite,
      run,
      runScene,
      askIriz,
      fixAlert,
      showToast,
      devicesIn,
      toggleShift: (id) =>
        updateFeatures((f) => ({
          ...f,
          energy: { ...f.energy, shiftables: f.energy.shiftables.map((s) => (s.id === id ? { ...s, auto: !s.auto } : s)) },
        })),
      setCareSettings: (patch) =>
        updateFeatures((f) => (f.care ? { ...f, care: { ...f.care, settings: { ...f.care.settings, ...patch } } } : f)),
      togglePump: () =>
        updateFeatures((f) => ({
          ...f,
          essentials: { ...f.essentials, water: { ...f.essentials.water, pumpOn: !f.essentials.water.pumpOn } },
        })),
      resolveRequest: (id) =>
        updateFeatures((f) => ({
          ...f,
          requests: f.requests?.map((r) => (r.id === id ? { ...r, status: 'done' } : r)),
        })),
      addMember: (member) =>
        updateFeatures((f) => ({ ...f, members: [...f.members, { ...member, id: newId('u') }] })),
      removeMember: (id) => updateFeatures((f) => ({ ...f, members: f.members.filter((m) => m.id !== id || m.you) })),
    }),
    [state, site, currency, switchSite, run, runScene, askIriz, fixAlert, showToast, devicesIn],
  );

  return <HomeContext.Provider value={value}>{children}</HomeContext.Provider>;
}

export function useHome() {
  const ctx = useContext(HomeContext);
  if (!ctx) throw new Error('useHome must be used inside HomeProvider');
  return ctx;
}
