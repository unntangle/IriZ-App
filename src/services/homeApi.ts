import type { Device, DeviceAction, FeatureData, HomeAlert, Scene, Site, Space, SystemInfo } from '@/data/types';
import * as mock from '@/data/mock';
import * as biz from '@/data/mockBusiness';
import { homeFeatures } from '@/data/featuresHome';

// The app talks to the IriZ cloud API through this interface.
// MockHomeApi powers the demo; replace with CloudHomeApi (REST + live updates over MQTT/WebSocket).

export interface HomeSnapshot {
  spaces: Space[];
  devices: Device[];
  scenes: Scene[];
  alerts: HomeAlert[];
  system: SystemInfo;
  features: FeatureData;
}

export interface HomeApi {
  getSites(): Promise<Site[]>;
  getSnapshot(siteId: string): Promise<HomeSnapshot>;
  /** Sends already safety-checked actions to the edge hub via the cloud. */
  sendActions(actions: DeviceAction[]): Promise<{ ok: boolean }>;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const SITES: Site[] = [
  { id: 'home', name: 'My Home', kind: 'home', city: 'Chennai', currency: '₹' },
  { id: 'clinic', name: 'Smile Dental Clinic', kind: 'business', city: 'Dubai', currency: 'AED' },
];

export class MockHomeApi implements HomeApi {
  async getSites(): Promise<Site[]> {
    return SITES;
  }

  async getSnapshot(siteId: string): Promise<HomeSnapshot> {
    await delay(150);
    if (siteId === 'clinic') {
      return {
        spaces: biz.bizSpaces,
        devices: biz.bizDevices,
        scenes: biz.bizScenes,
        alerts: biz.bizAlerts,
        system: biz.bizSystem,
        features: biz.bizFeatures,
      };
    }
    return {
      spaces: mock.spaces,
      devices: mock.devices,
      scenes: mock.scenes,
      alerts: mock.alerts,
      system: mock.systemInfo,
      features: homeFeatures,
    };
  }

  async sendActions(_actions: DeviceAction[]): Promise<{ ok: boolean }> {
    await delay(120);
    return { ok: true };
  }
}

/*
export class CloudHomeApi implements HomeApi {
  constructor(private baseUrl: string, private token: string) {}
  async getSnapshot(siteId: string) {
    const res = await fetch(`${this.baseUrl}/v1/sites/${siteId}/snapshot`, {
      headers: { Authorization: `Bearer ${this.token}` },
    });
    return res.json();
  }
  async sendActions(actions: DeviceAction[]) {
    const res = await fetch(`${this.baseUrl}/v1/sites/current/actions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ actions }),
    });
    return { ok: res.ok };
  }
}
*/

export const homeApi: HomeApi = new MockHomeApi();
