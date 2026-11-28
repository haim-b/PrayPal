import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import EventBus from 'js-event-bus';
import { DummyLogger } from 'logger-interface';
import { subscribe } from 'mvvm-lib-local';
import {
    Nusach,
    type Geoposition,
    type LocationService,
    type PermissionKind,
    type PermissionStatus,
    type PermissionsService,
    type SettingsService,
} from '@praypal/contracts';
import { JERUSALEM } from '@praypal/content';
import { LocationManagerImpl } from './location/LocationManagerImpl';
import { SettingsChangedEventPayload } from './settings/settings-events';
import { SettingsManagerImpl } from './settings/SettingsManagerImpl';
import { ZmanimManagerImpl } from './zmanim/ZmanimManagerImpl';

class MemorySettings implements SettingsService {
    constructor(readonly values = new Map<string, string>()) {}
    async get(key: string) {
        return this.values.get(key);
    }
    async set(key: string, value: string) {
        this.values.set(key, value);
    }
    async remove(key: string) {
        this.values.delete(key);
    }
}

class FakePermissions implements PermissionsService {
    constructor(public status: PermissionStatus) {}
    readonly request = vi.fn(async (_kind: PermissionKind) => this.status);
    async check(_kind: PermissionKind) {
        return this.status;
    }
}

const TEL_AVIV: Geoposition = { latitude: 32.08, longitude: 34.78 };

function fakeLocation(result: Geoposition | Error): LocationService {
    return {
        isSupported: true,
        getCurrentPosition: vi.fn(async () => {
            if (result instanceof Error) {
                throw result;
            }
            return result;
        }),
    };
}

async function createSettings(values: Record<string, string> = {}) {
    const bus = new EventBus();
    const storage = new MemorySettings(new Map(Object.entries(values)));
    const manager = new SettingsManagerImpl(storage, bus, new DummyLogger());
    await manager.load();
    return { manager, storage, bus };
}

describe('SettingsManagerImpl', () => {
    it('uses the defaults, then the stored values under the Xamarin keys', async () => {
        expect((await createSettings()).manager.get('nusach')).toBe(Nusach.Sfard);

        const { manager } = await createSettings({ Nusach: '2', IsInIsrael: 'false', UseLargeFont: 'oops' });
        expect(manager.get('nusach')).toBe(Nusach.EdotMizrach);
        expect(manager.get('isInIsrael')).toBe(false);
        expect(manager.get('useLargeFont')).toBe(false);
    });

    it('saves a change and announces it once', async () => {
        const { manager, storage, bus } = await createSettings();
        const changed: string[] = [];
        subscribe(bus, SettingsChangedEventPayload, (e) => changed.push(e.settingName));

        await manager.set('nusach', Nusach.EdotMizrach);
        await manager.set('nusach', Nusach.EdotMizrach);

        expect(storage.values.get('Nusach')).toBe(String(Nusach.EdotMizrach));
        expect(changed).toEqual(['nusach']);
    });
});

describe('LocationManagerImpl', () => {
    it('asks once on first use and turns location on when allowed', async () => {
        const { manager: settings } = await createSettings();
        const permissions = new FakePermissions('granted');
        const location = new LocationManagerImpl(fakeLocation(TEL_AVIV), permissions, settings, new DummyLogger());

        expect(await location.getCurrentPosition()).toEqual(TEL_AVIV);
        expect(settings.get('useLocation')).toBe(true);

        await location.getCurrentPosition();
        expect(permissions.request).toHaveBeenCalledTimes(1);
    });

    it('stays off when the user declines', async () => {
        const { manager: settings } = await createSettings();
        const location = new LocationManagerImpl(
            fakeLocation(TEL_AVIV),
            new FakePermissions('denied'),
            settings,
            new DummyLogger(),
        );

        expect(await location.getCurrentPosition()).toBeUndefined();
        expect(settings.get('useLocation')).toBe(false);
    });

    it('turns location off when the permission was taken away', async () => {
        const { manager: settings } = await createSettings({ UseLocation: 'true' });
        const location = new LocationManagerImpl(
            fakeLocation(new Error('denied')),
            new FakePermissions('denied'),
            settings,
            new DummyLogger(),
        );

        expect(await location.getCurrentPosition()).toBeUndefined();
        expect(settings.get('useLocation')).toBe(false);
    });
});

describe('ZmanimManagerImpl', () => {
    it('uses Jerusalem when location is off', async () => {
        const { manager: settings } = await createSettings({ LocationPermissionRequested: 'true' });
        const location = new LocationManagerImpl(
            fakeLocation(TEL_AVIV),
            new FakePermissions('prompt'),
            settings,
            new DummyLogger(),
        );
        const zmanim = new ZmanimManagerImpl(location, settings);

        expect(await zmanim.getPosition()).toEqual({ position: JERUSALEM, isDeviceLocation: false });
        expect(await zmanim.getShacharitInfo(new Date(2026, 5, 21, 12))).toBeDefined();
    });

    it('uses the device location when it is on', async () => {
        const { manager: settings } = await createSettings({ UseLocation: 'true' });
        const location = new LocationManagerImpl(
            fakeLocation(TEL_AVIV),
            new FakePermissions('granted'),
            settings,
            new DummyLogger(),
        );
        const zmanim = new ZmanimManagerImpl(location, settings);

        expect(await zmanim.getPosition()).toEqual({ position: TEL_AVIV, isDeviceLocation: true });
    });
});
