import type { FeatureData } from './types';

// Demo data for the Chennai home. All figures are illustrative.

export const homeFeatures: FeatureData = {
  energy: {
    todayKwh: 21.4,
    todayCost: 184,
    monthCost: 4380,
    monthForecast: 5650,
    savedThisMonth: 1240,
    week: [
      { day: 'Fri', kwh: 24.1 },
      { day: 'Sat', kwh: 27.8 },
      { day: 'Sun', kwh: 29.3 },
      { day: 'Mon', kwh: 22.6 },
      { day: 'Tue', kwh: 21.9 },
      { day: 'Wed', kwh: 20.7 },
      { day: 'Thu', kwh: 21.4 },
    ],
    tariff: [
      { label: 'Normal', from: 0, to: 9, rate: 7.5 },
      { label: 'Solar', from: 9, to: 16, rate: 6.4 },
      { label: 'Normal', from: 16, to: 18, rate: 7.5 },
      { label: 'Peak', from: 18, to: 22, rate: 9.0 },
      { label: 'Normal', from: 22, to: 24, rate: 7.5 },
    ],
    shiftables: [
      { id: 'geyser', name: 'Water heater', icon: 'water-outline', window: 'Heats 2–3 PM, keeps warm for evening', savingPerMonth: 320, auto: true },
      { id: 'pump', name: 'Borewell pump', icon: 'repeat-outline', window: 'Fills tanks 10 AM–12 PM', savingPerMonth: 210, auto: true },
      { id: 'precool', name: 'Bedroom pre-cool', icon: 'snow-outline', window: 'Cools 4:30–6 PM, eases off at peak', savingPerMonth: 540, auto: false },
      { id: 'washer', name: 'Washing machine', icon: 'shirt-outline', window: 'Suggests 11 AM–3 PM', savingPerMonth: 90, auto: false },
    ],
    topLoads: [
      { name: 'Air conditioners', kwh: 11.8 },
      { name: 'Water heater', kwh: 3.1 },
      { name: 'Kitchen', kwh: 2.6 },
      { name: 'Lighting', kwh: 1.9 },
      { name: 'Pump', kwh: 1.2 },
    ],
    tip: 'Living room AC ran 2 hours with nobody in the room yesterday. Turn on “AC off when empty” to save about ₹380 a month.',
  },
  essentials: {
    power: { source: 'grid', backupPct: 86, backupHours: 5.5, voltage: 228, voltageStatus: 'normal', outagesThisWeek: 3 },
    water: {
      tanks: [
        { name: 'Overhead tank', pct: 72 },
        { name: 'Sump', pct: 45 },
      ],
      pumpOn: false,
      pumpAuto: true,
      lastRun: 'Today, 10:20 AM',
    },
    solar: { todayKwh: 9.6, nowKw: 2.1 },
  },
  care: {
    name: 'Amma',
    relation: 'Mother',
    status: 'ok',
    lastSeen: { room: 'Kitchen', time: '9:42 AM' },
    timeline: [
      { time: '6:40 AM', text: 'Up and about in Master Bed', kind: 'wake' },
      { time: '7:15 AM', text: 'Kitchen activity · morning tea', kind: 'meal' },
      { time: '8:30 AM', text: 'Living room', kind: 'move' },
      { time: '9:42 AM', text: 'Kitchen activity', kind: 'meal' },
    ],
    contacts: [
      { name: 'Gokul', relation: 'Son · Dubai' },
      { name: 'Priya', relation: 'Daughter · Chennai' },
    ],
    settings: { fallAlerts: true, inactivityHours: 3, nightWander: true },
    sensorRooms: ['Master Bed', 'Bathroom', 'Kitchen', 'Living Room'],
  },
  digest: [
    {
      range: '20 – 26 Nov',
      headline: 'You saved ₹410 this week and nothing needed a visit.',
      stats: [
        { label: 'Energy', value: '167 kWh', note: '8% less than last week' },
        { label: 'Saved', value: '₹410', note: 'Bill Guardian' },
        { label: 'Power cuts', value: '3', note: 'Inverter handled all of them' },
        { label: 'Alerts', value: '5', note: '1 needed action' },
      ],
      highlights: [
        'Water heater shifted to solar hours on all 7 days.',
        'Main door was left open once (Tue, 6:10 PM). You locked it from the app.',
        'Kitchen leak sensor caught a drip; the valve closed in 4 seconds.',
        'Amma kept a regular routine all week.',
      ],
    },
  ],
  members: [
    { id: 'u1', name: 'Gokul', role: 'owner', rooms: 'all', you: true },
    { id: 'u2', name: 'Priya', role: 'family', rooms: 'all' },
    { id: 'u3', name: 'Amma', role: 'family', rooms: 'all' },
    { id: 'u4', name: 'Lakshmi (help)', role: 'staff', rooms: ['Kitchen', 'Dining', 'Living Room'], schedule: 'Mon–Sat, 8 AM–2 PM' },
    { id: 'u5', name: 'Guest Wi-Fi pass', role: 'guest', rooms: ['Guest Room'], schedule: 'Until 30 Nov' },
  ],
  health: [
    { id: 'h1', name: 'Main Controller (KNX IP)', status: 'ok', note: 'Online · firmware up to date' },
    { id: 'h2', name: 'Kitchen leak sensor', status: 'warning', note: 'Battery 18% · replacement booked', ticket: 'UB-1042' },
    { id: 'h3', name: 'Garden lights (Zigbee)', status: 'ok', note: 'Signal good' },
    { id: 'h4', name: 'Master Bed AC', status: 'warning', note: 'Runs 30% longer than usual · filter clean suggested' },
    { id: 'h5', name: 'Gate lock (Wi-Fi)', status: 'ok', note: 'Online' },
    { id: 'h6', name: 'Study desk light (Matter)', status: 'ok', note: 'Online' },
  ],
};
