// Domain model shared by app, web platform and backend (move to a shared package later).

export type DeviceKind = 'light' | 'dimmer' | 'curtain' | 'ac' | 'lock' | 'valve';

export type Protocol = 'knx' | 'matter' | 'modbus' | 'bacnet' | 'zigbee' | 'wifi';

export interface Device {
  id: string;
  name: string;
  spaceId: string;
  kind: DeviceKind;
  protocol: Protocol;
  online: boolean;
  /** Integrator-locked: owners and IriZ cannot change this device's logic. */
  protected?: boolean;
  on?: boolean;
  /** 0–100 for dimmers, curtain position (0 closed, 100 open) */
  level?: number;
  /** AC setpoint in °C */
  setpoint?: number;
  acMode?: 'cool' | 'dry' | 'fan' | 'auto';
  /** Locks: true = locked. Valves: true = closed. */
  secured?: boolean;
  lastChange?: string;
}

export interface Space {
  id: string;
  name: string;
  icon: string; // Ionicons name
  gradient: [string, string];
  image?: string; // remote URL or local asset URI, optional
}

export type DeviceAction =
  | { type: 'power'; deviceId: string; on: boolean }
  | { type: 'level'; deviceId: string; level: number }
  | { type: 'setpoint'; deviceId: string; setpoint: number }
  | { type: 'secure'; deviceId: string; secured: boolean };

export interface Scene {
  id: string;
  name: string;
  icon: string;
  gradient: [string, string];
  image?: string;
  description: string;
  actions: DeviceAction[];
}

export type AlertKind = 'leak' | 'power' | 'door' | 'weather' | 'system' | 'energy';

export interface HomeAlert {
  id: string;
  kind: AlertKind;
  title: string;
  detail: string;
  time: string;
  severity: 'info' | 'warning' | 'critical';
  /** Optional one-tap fix offered in the alert */
  fix?: { label: string; action: DeviceAction };
  resolved?: boolean;
}

export interface ChatMessage {
  id: string;
  from: 'user' | 'iriz';
  text: string;
  at: number;
}

export interface SystemInfo {
  homeName: string;
  controller: { name: string; deviceCount: number; online: number };
  warrantiesExpiring: number;
  drawings: string;
  lastService: string;
  weather: { tempC: number; condition: 'sunny' | 'cloudy' | 'rain' };
}

// ---------- Sites (one IriZ for home and business) ----------

export interface Site {
  id: string;
  name: string;
  kind: 'home' | 'business';
  city: string;
  currency: '₹' | 'AED';
}

// ---------- Bill Guardian ----------

export interface TariffBand {
  label: 'Solar' | 'Normal' | 'Peak';
  from: number; // hour 0–24
  to: number;
  rate: number; // per kWh
}

export interface Shiftable {
  id: string;
  name: string;
  icon: string;
  window: string; // when IriZ runs it
  savingPerMonth: number;
  auto: boolean;
}

export interface EnergyInfo {
  todayKwh: number;
  todayCost: number;
  monthCost: number;
  monthForecast: number;
  savedThisMonth: number;
  week: { day: string; kwh: number }[];
  tariff: TariffBand[];
  shiftables: Shiftable[];
  topLoads: { name: string; kwh: number }[];
  tip: string;
}

// ---------- Essentials Shield ----------

export interface EssentialsInfo {
  power: {
    source: 'grid' | 'inverter' | 'generator';
    backupPct: number;
    backupHours: number;
    voltage: number;
    voltageStatus: 'normal' | 'low' | 'high';
    outagesThisWeek: number;
  };
  water: { tanks: { name: string; pct: number }[]; pumpOn: boolean; pumpAuto: boolean; lastRun: string };
  solar?: { todayKwh: number; nowKw: number };
}

// ---------- Care mode ----------

export interface CareProfile {
  name: string;
  relation: string;
  status: 'ok' | 'check' | 'alert';
  lastSeen: { room: string; time: string };
  timeline: { time: string; text: string; kind: 'wake' | 'move' | 'meal' | 'rest' | 'alert' }[];
  contacts: { name: string; relation: string }[];
  settings: { fallAlerts: boolean; inactivityHours: number; nightWander: boolean };
  sensorRooms: string[];
}

// ---------- Owner Digest ----------

export interface DigestWeek {
  range: string;
  headline: string;
  stats: { label: string; value: string; note?: string }[];
  highlights: string[];
}

// ---------- Members & roles ----------

export type Role = 'owner' | 'family' | 'staff' | 'guest';

export interface Member {
  id: string;
  name: string;
  role: Role;
  rooms: 'all' | string[];
  schedule?: string;
  you?: boolean;
}

// ---------- Device health (Self-Healing Care) ----------

export interface DeviceHealth {
  id: string;
  name: string;
  status: 'ok' | 'warning' | 'offline';
  note: string;
  ticket?: string;
}

// ---------- IriZ for Spaces (business) ----------

export interface ComfortRequest {
  id: string;
  zone: string;
  from: string;
  text: string;
  time: string;
  status: 'done' | 'pending';
}

export interface FeatureData {
  energy: EnergyInfo;
  essentials: EssentialsInfo;
  care?: CareProfile;
  digest: DigestWeek[];
  members: Member[];
  health: DeviceHealth[];
  requests?: ComfortRequest[];
}
