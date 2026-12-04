import type { Device, HomeAlert, Scene, Space, SystemInfo, ChatMessage } from './types';
import { IMG } from './images';

// Demo home used until the backend is connected. Mirrors the screens on ubiqautomation.com/iriz-app.

export const spaces: Space[] = [
  { id: 'living', name: 'Living Room', icon: 'tv-outline', gradient: ['#4A3B2E', '#1C1712'], image: IMG.living },
  { id: 'dining', name: 'Dining', icon: 'restaurant-outline', gradient: ['#5B4A36', '#1E1812'], image: IMG.dining },
  { id: 'master', name: 'Master Bed', icon: 'bed-outline', gradient: ['#3D3A44', '#141318'], image: IMG.master },
  { id: 'kitchen', name: 'Kitchen', icon: 'cafe-outline', gradient: ['#54504A', '#191816'], image: IMG.kitchen },
  { id: 'theatre', name: 'Theatre', icon: 'film-outline', gradient: ['#2E2A3A', '#0E0C14'], image: IMG.theatre },
  { id: 'exterior', name: 'Exterior', icon: 'leaf-outline', gradient: ['#2F4A55', '#0D171B'], image: IMG.exterior },
  { id: 'study', name: 'Study', icon: 'book-outline', gradient: ['#4B4033', '#17130F'], image: IMG.study },
  { id: 'lighting', name: 'Lighting', icon: 'bulb-outline', gradient: ['#5A4A2C', '#1A150C'], image: IMG.lighting },
  { id: 'guest', name: 'Guest Room', icon: 'person-outline', gradient: ['#3F3B4A', '#131218'], image: IMG.guest },
];

const d = (
  id: string,
  name: string,
  spaceId: string,
  kind: Device['kind'],
  extra: Partial<Device> = {},
): Device => ({ id, name, spaceId, kind, protocol: 'knx', online: true, ...extra });

export const devices: Device[] = [
  d('liv-main', 'Main lights', 'living', 'dimmer', { on: true, level: 70 }),
  d('liv-cove', 'Cove lights', 'living', 'dimmer', { on: false, level: 40 }),
  d('liv-curtain', 'Curtains', 'living', 'curtain', { level: 100 }),
  d('liv-ac', 'AC', 'living', 'ac', { on: false, setpoint: 24, acMode: 'cool' }),
  d('din-pendant', 'Pendant', 'dining', 'dimmer', { on: false, level: 60 }),
  d('din-ac', 'AC', 'dining', 'ac', { on: false, setpoint: 24, acMode: 'cool' }),
  d('mb-main', 'Main lights', 'master', 'dimmer', { on: false, level: 50 }),
  d('mb-reading', 'Reading lamp', 'master', 'light', { on: false }),
  d('mb-curtain', 'Blackout curtains', 'master', 'curtain', { level: 0 }),
  d('mb-ac', 'AC', 'master', 'ac', { on: true, setpoint: 23, acMode: 'cool' }),
  d('kit-main', 'Kitchen lights', 'kitchen', 'light', { on: true }),
  d('kit-valve', 'Main water valve', 'kitchen', 'valve', { secured: false, protected: true }),
  d('th-lights', 'Theatre lights', 'theatre', 'dimmer', { on: false, level: 20 }),
  d('th-ac', 'AC', 'theatre', 'ac', { on: false, setpoint: 22, acMode: 'cool' }),
  d('ext-garden', 'Garden lights', 'exterior', 'light', { on: false, protocol: 'zigbee' }),
  d('ext-gate', 'Gate', 'exterior', 'lock', { secured: true, protocol: 'wifi' }),
  d('ext-door', 'Main door', 'exterior', 'lock', { secured: true }),
  d('st-desk', 'Desk light', 'study', 'light', { on: false, protocol: 'matter' }),
  d('st-ac', 'AC', 'study', 'ac', { on: false, setpoint: 25, acMode: 'cool' }),
  d('gr-main', 'Main lights', 'guest', 'dimmer', { on: false, level: 60 }),
  d('gr-ac', 'AC', 'guest', 'ac', { on: false, setpoint: 24, acMode: 'cool' }),
];

const lightsIn = (spaceIds: string[], on: boolean) =>
  devices
    .filter((x) => spaceIds.includes(x.spaceId) && (x.kind === 'light' || x.kind === 'dimmer'))
    .map((x) => ({ type: 'power' as const, deviceId: x.id, on }));

export const scenes: Scene[] = [
  {
    id: 'morning', name: 'Morning', icon: 'sunny-outline', gradient: ['#6B5A3E', '#1E1912'], image: IMG.morning,
    description: 'Curtains open and lights on',
    actions: [
      { type: 'level', deviceId: 'liv-curtain', level: 100 },
      { type: 'level', deviceId: 'mb-curtain', level: 100 },
      { type: 'power', deviceId: 'liv-main', on: true },
      { type: 'level', deviceId: 'liv-main', level: 80 },
      { type: 'power', deviceId: 'mb-main', on: true },
      { type: 'level', deviceId: 'mb-main', level: 60 },
      { type: 'power', deviceId: 'kit-main', on: true },
    ],
  },
  {
    id: 'warm', name: 'Warm', icon: 'flame-outline', gradient: ['#6A4024', '#1F120A'], image: IMG.warm,
    description: 'Soft warm lights in living and dining',
    actions: [
      { type: 'level', deviceId: 'liv-main', level: 45 },
      { type: 'power', deviceId: 'liv-cove', on: true },
      { type: 'level', deviceId: 'din-pendant', level: 50 },
    ],
  },
  {
    id: 'dinner', name: 'Dinner', icon: 'restaurant-outline', gradient: ['#5B4A36', '#1E1812'], image: IMG.dinner,
    description: 'Pendant at 60%, living dimmed',
    actions: [
      { type: 'level', deviceId: 'din-pendant', level: 60 },
      { type: 'level', deviceId: 'liv-main', level: 30 },
    ],
  },
  {
    id: 'movie', name: 'Movie', icon: 'film-outline', gradient: ['#2E2A3A', '#0E0C14'], image: IMG.movie,
    description: 'Lights 20%, curtains closed, AC 24°C',
    actions: [
      { type: 'level', deviceId: 'liv-main', level: 20 },
      { type: 'power', deviceId: 'liv-cove', on: false },
      { type: 'level', deviceId: 'liv-curtain', level: 0 },
      { type: 'power', deviceId: 'liv-ac', on: true },
      { type: 'setpoint', deviceId: 'liv-ac', setpoint: 24 },
    ],
  },
  {
    id: 'reading', name: 'Reading', icon: 'book-outline', gradient: ['#4B4033', '#17130F'], image: IMG.reading,
    description: 'Reading lamp and desk light on',
    actions: [
      { type: 'power', deviceId: 'mb-reading', on: true },
      { type: 'power', deviceId: 'st-desk', on: true },
    ],
  },
  {
    id: 'leave', name: 'Leave Home', icon: 'walk-outline', gradient: ['#2F4A55', '#0D171B'], image: IMG.leave,
    description: 'All lights and ACs off, doors locked',
    actions: [
      ...lightsIn(spaces.map((s) => s.id), false),
      ...devices.filter((x) => x.kind === 'ac').map((x) => ({ type: 'power' as const, deviceId: x.id, on: false })),
      { type: 'secure', deviceId: 'ext-door', secured: true },
      { type: 'secure', deviceId: 'ext-gate', secured: true },
    ],
  },
  {
    id: 'monsoon', name: 'Monsoon', icon: 'rainy-outline', gradient: ['#34404A', '#0F1418'], image: IMG.monsoon,
    description: 'Close curtains, garden lights on, AC to dry',
    actions: [
      { type: 'level', deviceId: 'liv-curtain', level: 0 },
      { type: 'power', deviceId: 'ext-garden', on: true },
    ],
  },
  {
    id: 'goodnight', name: 'Goodnight', icon: 'moon-outline', gradient: ['#25233A', '#0B0A12'], image: IMG.goodnight,
    description: 'Lights off, doors locked, bedroom AC 24°C',
    actions: [
      ...lightsIn(spaces.map((s) => s.id), false),
      { type: 'level', deviceId: 'mb-curtain', level: 0 },
      { type: 'secure', deviceId: 'ext-door', secured: true },
      { type: 'power', deviceId: 'mb-ac', on: true },
      { type: 'setpoint', deviceId: 'mb-ac', setpoint: 24 },
    ],
  },
  {
    id: 'party', name: 'Party', icon: 'musical-notes-outline', gradient: ['#4A2B5E', '#140B1C'], image: IMG.party,
    description: 'Living and garden lights full',
    actions: [
      { type: 'level', deviceId: 'liv-main', level: 100 },
      { type: 'power', deviceId: 'liv-cove', on: true },
      { type: 'power', deviceId: 'ext-garden', on: true },
    ],
  },
];

export const alerts: HomeAlert[] = [
  {
    id: 'a1', kind: 'leak', title: 'Water Leak', detail: 'Kitchen · main valve closed', time: '2 min ago',
    severity: 'critical',
  },
  {
    id: 'a2', kind: 'power', title: 'Power Cut', detail: 'Inverter on · essentials only', time: '18 min ago',
    severity: 'warning',
  },
  {
    id: 'a3', kind: 'door', title: 'Main Door', detail: 'Left open 10 min · tap to lock', time: '1 hour ago',
    severity: 'warning', fix: { label: 'Lock now', action: { type: 'secure', deviceId: 'ext-door', secured: true } },
  },
  {
    id: 'a4', kind: 'weather', title: 'Heavy Rain', detail: 'Monsoon scene started', time: '3 hours ago',
    severity: 'info',
  },
  {
    id: 'a5', kind: 'system', title: 'System Check', detail: 'All devices healthy', time: 'Today, 6:00 AM',
    severity: 'info',
  },
];

export const systemInfo: SystemInfo = {
  homeName: 'My Home',
  controller: { name: 'Main Controller', deviceCount: 64, online: 64 },
  warrantiesExpiring: 3,
  drawings: 'Wiring map',
  lastService: '12 Oct',
  weather: { tempC: 31, condition: 'cloudy' },
};

export const welcomeMessages: ChatMessage[] = [
  {
    id: 'w1',
    from: 'iriz',
    text: "Hi, I'm IriZ. Ask me to set a scene, check the doors, or change the AC. Try “Set up movie mode in the living room”.",
    at: Date.now(),
  },
];
