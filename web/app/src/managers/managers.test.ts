import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import EventBus from 'js-event-bus';
import { DummyLogger } from 'logger-interface';
import { subscribe } from 'mvvm-lib-local';
import {
    Gender,
    Nusach,
    PurimDays,
    type GeoFix,
    type Geoposition,
    type LocationService,
    type PermissionKind,
    type PermissionStatus,
    type PermissionsService,
    type SettingsService,
} from '@praypal/contracts';
import { JERUSALEM } from '@praypal/content';
import { getSpeed, LocationManagerImpl, TRAVELLING_SPEED_MPS } from './location/LocationManagerImpl';
import { SettingsChangedEventPayload } from './settings/settings-events';
import { SettingsManagerImpl } from './settings/SettingsManagerImpl';
import { getTextSize, getTextSizeMode, MAX_TEXT_SIZE } from './settings/text-size';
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

function fakeLocation(result: Geoposition | Error, fixes: GeoFix[] = []): LocationService {
    return {
        isSupported: true,
        getCurrentPosition: vi.fn(async () => {
            if (result instanceof Error) {
                throw result;
            }
            return result;
        }),
        getFix: vi.fn(async () => {
            const fix = fixes.shift();
            if (!fix) {
                throw new Error('No fix');
            }
            return fix;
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

    it('reads the size setting, as the Xamarin app or this one saved it (issue #66)', async () => {
        const read = async (values: Record<string, string>) => {
            const { manager } = await createSettings(values);
            return [getTextSizeMode(manager), getTextSize(manager)];
        };
        expect(await read({})).toEqual(['regular', 18]);
        expect(await read({ UseLargeFont: 'true' })).toEqual(['large', 22]);
        expect(await read({ UseLargeFont: 'true', UsePinchTextSize: 'true' })).toEqual(['pinch', 22]);
        expect(await read({ UsePinchTextSize: 'true', PinchedTextSize: '26.5' })).toEqual(['pinch', 26.5]);
        expect(await read({ UsePinchTextSize: 'true', PinchedTextSize: '900' })).toEqual(['pinch', MAX_TEXT_SIZE]);
        expect(await read({ UsePinchTextSize: 'false', PinchedTextSize: '30' })).toEqual(['regular', 18]);
    });

    it('shows both wordings until the user picks one (issue #67)', async () => {
        const { manager, storage } = await createSettings();
        expect(manager.get('gender')).toBe(Gender.Both);

        await manager.set('gender', Gender.Female);
        expect((await createSettings(Object.fromEntries(storage.values))).manager.get('gender')).toBe(Gender.Female);
    });

    it('has Purim on the 14th until the user picks otherwise (issue #71)', async () => {
        const { manager, storage } = await createSettings();
        expect(manager.get('purimDays')).toBe(PurimDays.Fourteenth);

        await manager.set('purimDays', PurimDays.Fifteenth);
        expect((await createSettings(Object.fromEntries(storage.values))).manager.get('purimDays')).toBe(PurimDays.Fifteenth);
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

describe('LocationManagerImpl travelling', () => {
    const at = (minutes: number) => new Date(2026, 10, 29, 12, minutes).getTime();

    it('uses the reported speed, or else the distance since the last fix', () => {
        expect(getSpeed({ ...TEL_AVIV, speed: 30, timestamp: at(0) }, undefined)).toBe(30);
        expect(getSpeed({ ...TEL_AVIV, timestamp: at(0) }, undefined)).toBeUndefined();

        // About 1.1 km north in one minute: ~67 km/h.
        const speed = getSpeed({ latitude: 32.09, longitude: 34.78, timestamp: at(1) }, { ...TEL_AVIV, timestamp: at(0) })!;
        expect(speed * 3.6).toBeGreaterThan(60);
        expect(speed * 3.6).toBeLessThan(75);

        // Fixes an hour apart are too old to compare.
        expect(getSpeed({ latitude: 32.09, longitude: 34.78, timestamp: at(60) }, { ...TEL_AVIV, timestamp: at(0) })).toBeUndefined();
    });

    it('is travelling above walking speed, and caches the answer', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        try {
            vi.setSystemTime(at(0));
            const { manager: settings } = await createSettings({ UseLocation: 'true' });
            const service = fakeLocation(TEL_AVIV, [
                { ...TEL_AVIV, speed: TRAVELLING_SPEED_MPS + 1, timestamp: at(0) },
                { ...TEL_AVIV, speed: 1, timestamp: at(6) },
            ]);
            const location = new LocationManagerImpl(service, new FakePermissions('granted'), settings, new DummyLogger());

            expect(await location.isTravelling()).toBe(true);
            expect(await location.isTravelling()).toBe(true);
            expect(service.getFix).toHaveBeenCalledTimes(1);

            vi.setSystemTime(at(6));
            expect(await location.isTravelling()).toBe(false);
        } finally {
            vi.useRealTimers();
        }
    });

    it('is not travelling when location is off or fails', async () => {
        const { manager: off } = await createSettings({ LocationPermissionRequested: 'true' });
        expect(await new LocationManagerImpl(fakeLocation(TEL_AVIV), new FakePermissions('prompt'), off, new DummyLogger()).isTravelling()).toBe(false);

        const { manager: on } = await createSettings({ UseLocation: 'true' });
        expect(await new LocationManagerImpl(fakeLocation(TEL_AVIV), new FakePermissions('granted'), on, new DummyLogger()).isTravelling()).toBe(false);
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
