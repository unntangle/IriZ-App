import type { Device, DeviceAction } from '@/data/types';

// Safety rails: every change (from a tap, a scene, or IriZ) passes through here.
// The same rules run again on the edge hub, so a modified app cannot bypass them.

export interface SafetyResult {
  allowed: DeviceAction[];
  blocked: { action: DeviceAction; reason: string }[];
}

const AC_MIN = 16;
const AC_MAX = 30;

export function checkActions(actions: DeviceAction[], devices: Device[]): SafetyResult {
  const byId = new Map(devices.map((x) => [x.id, x]));
  const result: SafetyResult = { allowed: [], blocked: [] };

  for (const action of actions) {
    const device = byId.get(action.deviceId);
    if (!device) {
      result.blocked.push({ action, reason: 'Unknown device' });
      continue;
    }
    if (!device.online) {
      result.blocked.push({ action, reason: `${device.name} is offline` });
      continue;
    }
    if (device.protected) {
      result.blocked.push({ action, reason: `${device.name} is locked by your installer` });
      continue;
    }
    if (action.type === 'setpoint' && (action.setpoint < AC_MIN || action.setpoint > AC_MAX)) {
      result.blocked.push({ action, reason: `AC can be set between ${AC_MIN}°C and ${AC_MAX}°C` });
      continue;
    }
    result.allowed.push(action);
  }
  return result;
}

export function applyActions(devices: Device[], actions: DeviceAction[]): Device[] {
  if (actions.length === 0) return devices;
  const now = new Date().toISOString();
  return devices.map((device) => {
    let next = device;
    for (const a of actions) {
      if (a.deviceId !== device.id) continue;
      switch (a.type) {
        case 'power':
          next = { ...next, on: a.on, lastChange: now };
          break;
        case 'level':
          next = {
            ...next,
            level: Math.max(0, Math.min(100, a.level)),
            on: next.kind === 'dimmer' ? a.level > 0 : next.on,
            lastChange: now,
          };
          break;
        case 'setpoint':
          next = { ...next, setpoint: a.setpoint, lastChange: now };
          break;
        case 'secure':
          next = { ...next, secured: a.secured, lastChange: now };
          break;
      }
    }
    return next;
  });
}
