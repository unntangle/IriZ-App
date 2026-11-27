import type { Device, FeatureData, HomeAlert, Scene, Space, SystemInfo } from './types';
import { IMG } from './images';

// Demo business site: a clinic in Dubai. Shows IriZ for Spaces and commercial Bill Guardian.

export const bizSpaces: Space[] = [
  { id: 'reception', name: 'Reception', icon: 'people-outline', gradient: ['#3E4A55', '#12171B'], image: IMG.reception },
  { id: 'waiting', name: 'Waiting Area', icon: 'cafe-outline', gradient: ['#4B4033', '#17130F'], image: IMG.waiting },
  { id: 'consult1', name: 'Consult 1', icon: 'medkit-outline', gradient: ['#2F4A55', '#0D171B'], image: IMG.consult1 },
  { id: 'consult2', name: 'Consult 2', icon: 'medkit-outline', gradient: ['#34404A', '#0F1418'], image: IMG.consult2 },
  { id: 'pharmacy', name: 'Pharmacy', icon: 'flask-outline', gradient: ['#3D3A44', '#141318'], image: IMG.pharmacy },
  { id: 'staff', name: 'Staff Room', icon: 'person-outline', gradient: ['#4A3B2E', '#1C1712'], image: IMG.staff },
];

const d = (id: string, name: string, spaceId: string, kind: Device['kind'], extra: Partial<Device> = {}): Device => ({
  id,
  name,
  spaceId,
  kind,
  protocol: 'knx',
  online: true,
  ...extra,
});

export const bizDevices: Device[] = [
  d('rec-lights', 'Ceiling lights', 'reception', 'dimmer', { on: true, level: 80 }),
  d('rec-ac', 'VRF indoor unit', 'reception', 'ac', { on: true, setpoint: 23, protocol: 'modbus' }),
  d('wait-lights', 'Lights', 'waiting', 'dimmer', { on: true, level: 70 }),
  d('wait-ac', 'VRF indoor unit', 'waiting', 'ac', { on: true, setpoint: 23, protocol: 'modbus' }),
  d('c1-lights', 'Lights', 'consult1', 'dimmer', { on: true, level: 90 }),
  d('c1-ac', 'VRF indoor unit', 'consult1', 'ac', { on: true, setpoint: 22, protocol: 'modbus' }),
  d('c1-blind', 'Blinds', 'consult1', 'curtain', { level: 50 }),
  d('c2-lights', 'Lights', 'consult2', 'dimmer', { on: false, level: 90 }),
  d('c2-ac', 'VRF indoor unit', 'consult2', 'ac', { on: false, setpoint: 23, protocol: 'modbus' }),
  d('ph-lights', 'Lights', 'pharmacy', 'light', { on: true }),
  d('ph-fridge', 'Medicine fridge', 'pharmacy', 'valve', { secured: true, protected: true, name: 'Medicine fridge' }),
  d('st-lights', 'Lights', 'staff', 'light', { on: false }),
  d('main-door', 'Main door', 'reception', 'lock', { secured: false }),
  d('shutter', 'Front shutter', 'reception', 'lock', { secured: false, protocol: 'wifi' }),
];

export const bizScenes: Scene[] = [
  {
    id: 'open', name: 'Open Clinic', icon: 'sunny-outline', gradient: ['#6B5A3E', '#1E1912'], image: IMG.reception,
    description: 'Lights on, AC to 23°C, doors unlocked',
    actions: [
      ...['rec-lights', 'wait-lights', 'c1-lights', 'c2-lights'].map((id) => ({ type: 'power' as const, deviceId: id, on: true })),
      ...['rec-ac', 'wait-ac', 'c1-ac', 'c2-ac'].map((id) => ({ type: 'power' as const, deviceId: id, on: true })),
      { type: 'secure', deviceId: 'main-door', secured: false },
      { type: 'secure', deviceId: 'shutter', secured: false },
    ],
  },
  {
    id: 'lunch', name: 'Lunch Break', icon: 'restaurant-outline', gradient: ['#5B4A36', '#1E1812'], image: IMG.waiting,
    description: 'Consult rooms dimmed, AC to 26°C',
    actions: [
      { type: 'level', deviceId: 'c1-lights', level: 20 },
      { type: 'power', deviceId: 'c2-lights', on: false },
      { type: 'setpoint', deviceId: 'c1-ac', setpoint: 26 },
      { type: 'setpoint', deviceId: 'c2-ac', setpoint: 26 },
    ],
  },
  {
    id: 'close', name: 'Close Clinic', icon: 'moon-outline', gradient: ['#25233A', '#0B0A12'], image: IMG.corridor,
    description: 'Everything off, shutter and door locked',
    actions: [
      ...['rec-lights', 'wait-lights', 'c1-lights', 'c2-lights', 'ph-lights', 'st-lights'].map((id) => ({ type: 'power' as const, deviceId: id, on: false })),
      ...['rec-ac', 'wait-ac', 'c1-ac', 'c2-ac'].map((id) => ({ type: 'power' as const, deviceId: id, on: false })),
      { type: 'secure', deviceId: 'main-door', secured: true },
      { type: 'secure', deviceId: 'shutter', secured: true },
    ],
  },
  {
    id: 'cleaning', name: 'Cleaning', icon: 'sparkles-outline', gradient: ['#2F4A55', '#0D171B'], image: IMG.consult1,
    description: 'All lights full, AC off',
    actions: [
      ...['rec-lights', 'wait-lights', 'c1-lights', 'c2-lights', 'ph-lights', 'st-lights'].map((id) => ({ type: 'power' as const, deviceId: id, on: true })),
      ...['rec-ac', 'wait-ac', 'c1-ac', 'c2-ac'].map((id) => ({ type: 'power' as const, deviceId: id, on: false })),
    ],
  },
];

export const bizAlerts: HomeAlert[] = [
  {
    id: 'b1', kind: 'door', title: 'Front Shutter', detail: 'Still open after closing time', time: '9:05 PM yesterday',
    severity: 'warning', fix: { label: 'Lock now', action: { type: 'secure', deviceId: 'shutter', secured: true } },
  },
  { id: 'b2', kind: 'energy', title: 'After-hours AC', detail: 'Consult 1 AC ran 2 h after closing', time: 'Yesterday', severity: 'warning' },
  { id: 'b3', kind: 'system', title: 'Medicine Fridge', detail: 'Holding 4.1°C · normal', time: 'Today, 8:00 AM', severity: 'info' },
];

export const bizSystem: SystemInfo = {
  homeName: 'Smile Dental Clinic',
  controller: { name: 'Main Controller', deviceCount: 38, online: 38 },
  warrantiesExpiring: 1,
  drawings: 'Electrical + HVAC',
  lastService: '3 Nov',
  weather: { tempC: 27, condition: 'sunny' },
};

export const bizFeatures: FeatureData = {
  energy: {
    todayKwh: 142,
    todayCost: 54,
    monthCost: 1390,
    monthForecast: 1760,
    savedThisMonth: 312,
    week: [
      { day: 'Fri', kwh: 61 },
      { day: 'Sat', kwh: 158 },
      { day: 'Sun', kwh: 151 },
      { day: 'Mon', kwh: 149 },
      { day: 'Tue', kwh: 147 },
      { day: 'Wed', kwh: 139 },
      { day: 'Thu', kwh: 142 },
    ],
    tariff: [
      { label: 'Normal', from: 0, to: 24, rate: 0.38 },
    ],
    shiftables: [
      { id: 'afterhours', name: 'AC off after closing', icon: 'snow-outline', window: 'Switches off empty zones 15 min after Close', savingPerMonth: 160, auto: true },
      { id: 'occupancy', name: 'Empty-room lights', icon: 'bulb-outline', window: 'Consult rooms dim when empty for 10 min', savingPerMonth: 70, auto: true },
      { id: 'precool', name: 'Smart pre-cool', icon: 'thermometer-outline', window: 'Starts 25 min before the first appointment', savingPerMonth: 95, auto: false },
    ],
    topLoads: [
      { name: 'VRF air conditioning', kwh: 96 },
      { name: 'Dental equipment', kwh: 21 },
      { name: 'Lighting', kwh: 14 },
      { name: 'Medicine fridge', kwh: 6 },
      { name: 'IT and signage', kwh: 5 },
    ],
    tip: 'Consult 2 was booked only 2 days this week. Turning its AC off on free days saves about AED 70 a month.',
  },
  essentials: {
    power: { source: 'grid', backupPct: 100, backupHours: 2, voltage: 231, voltageStatus: 'normal', outagesThisWeek: 0 },
    water: { tanks: [{ name: 'Rooftop tank', pct: 81 }], pumpOn: false, pumpAuto: true, lastRun: 'Today, 6:00 AM' },
  },
  digest: [
    {
      range: '20 – 26 Nov',
      headline: 'AED 96 saved and staff comfort requests handled in under a minute.',
      stats: [
        { label: 'Energy', value: '947 kWh', note: '6% less than last week' },
        { label: 'Saved', value: 'AED 96', note: 'After-hours AC off' },
        { label: 'Comfort requests', value: '14', note: 'All solved by IriZ' },
        { label: 'Shutter', value: 'Locked 6/6', note: '1 reminder sent' },
      ],
      highlights: [
        'AC switched off after closing on all 6 working days.',
        'Medicine fridge stayed between 2°C and 8°C all week.',
        'Reception asked for “a bit warmer” 5 times; IriZ suggests 24°C as the default.',
      ],
    },
  ],
  members: [
    { id: 'm1', name: 'Gokul', role: 'owner', rooms: 'all', you: true },
    { id: 'm2', name: 'Dr. Sara', role: 'staff', rooms: ['Consult 1'], schedule: 'Sun–Thu, 9 AM–6 PM' },
    { id: 'm3', name: 'Dr. Arjun', role: 'staff', rooms: ['Consult 2'], schedule: 'Mon, Wed, 2–8 PM' },
    { id: 'm4', name: 'Front desk', role: 'staff', rooms: ['Reception', 'Waiting Area'], schedule: 'Opening hours' },
    { id: 'm5', name: 'Cleaning crew', role: 'guest', rooms: 'all', schedule: 'Daily, 8–9 PM' },
  ],
  health: [
    { id: 'bh1', name: 'Main Controller (KNX IP)', status: 'ok', note: 'Online' },
    { id: 'bh2', name: 'VRF gateway (Modbus)', status: 'ok', note: '4 indoor units reporting' },
    { id: 'bh3', name: 'Consult 1 VRF unit', status: 'warning', note: 'Filter due in 9 days', ticket: 'UB-2019' },
    { id: 'bh4', name: 'Shutter controller (Wi-Fi)', status: 'ok', note: 'Online' },
    { id: 'bh5', name: 'Fridge temperature probe', status: 'ok', note: '4.1°C' },
  ],
  requests: [
    { id: 'r1', zone: 'Reception', from: 'Front desk', text: 'A bit warmer please', time: '9:12 AM', status: 'done' },
    { id: 'r2', zone: 'Consult 1', from: 'Dr. Sara', text: 'Blinds down, glare on screen', time: '10:40 AM', status: 'done' },
    { id: 'r3', zone: 'Waiting Area', from: 'Front desk', text: 'Too cold for patients', time: '11:05 AM', status: 'pending' },
  ],
};
