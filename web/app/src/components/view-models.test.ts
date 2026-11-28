import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { DummyLogger } from 'logger-interface';
import { SingleConcurrentInteractionManager } from 'mvvm-mobx';
import type { RoutesManager } from 'mvvm-lib-local';
import { runInAction } from 'mobx';
import type { CompassService, PermissionsService, TelemetryService } from '@praypal/contracts';
import '../i18n';
import type { LocationManager } from '../managers/location/LocationManager';
import type { PrayersManager } from '../managers/prayers/PrayersManager';
import { DEFAULT_SETTINGS, type AppSettings, type SettingName } from '../managers/settings/app-settings';
import type { SettingsManager } from '../managers/settings/SettingsManager';
import type { ZmanimManager } from '../managers/zmanim/ZmanimManager';
import { MainViewModel } from './layout/MainViewModel';
import { CalendarViewModel } from './pages/calendar/CalendarViewModel';
import { CompassViewModel } from './pages/prayer-direction/CompassViewModel';
import { PrayerDirectionViewModel } from './pages/prayer-direction/PrayerDirectionViewModel';
import { PsalmsSelectionViewModel } from './pages/psalms/PsalmsSelectionViewModel';

function fakeSettings(firstRun = false): SettingsManager {
    const values: AppSettings = { ...DEFAULT_SETTINGS };
    return {
        load: async () => {},
        isFirstRun: () => firstRun,
        get: <K extends SettingName>(name: K) => values[name],
        set: async <K extends SettingName>(name: K, value: AppSettings[K]) => {
            values[name] = value;
        },
        getValue: async () => undefined,
        setValue: async () => {},
    };
}

const routes: RoutesManager = { goTo: vi.fn(), goBack: vi.fn() };

describe('MainViewModel', () => {
    it('opens the settings on the first run, and the summary afterwards', () => {
        expect(new MainViewModel(fakeSettings(true), routes).defaultRoute).toBe('settings');
        expect(new MainViewModel(fakeSettings(false), routes).defaultRoute).toBe('summary');
    });

    it('lists five tabs', () => {
        expect(new MainViewModel(fakeSettings(), routes).tabs.map((tab) => tab.path)).toEqual([
            'summary',
            'prayers',
            'books',
            'tools',
            'settings',
        ]);
    });

    it('swipes to the neighbouring tab, and no further than the first and the last', () => {
        const goTo = vi.fn();
        const vm = new MainViewModel(fakeSettings(), { goTo, goBack: vi.fn() });
        const tab = (path: string) => vm.childViewModels.find((child) => child.path === path);

        vm.showAdjacentTab(tab('prayers'), 1);
        vm.showAdjacentTab(tab('prayers'), -1);
        vm.showAdjacentTab(tab('summary'), -1);
        vm.showAdjacentTab(tab('settings'), 1);
        vm.showAdjacentTab(tab('about'), 1);
        vm.showAdjacentTab(undefined, 1);

        expect(goTo.mock.calls).toEqual([['/books'], ['/summary']]);
    });
});

describe('PsalmsSelectionViewModel', () => {
    const createPsalms = () =>
        new PsalmsSelectionViewModel(
            {} as ZmanimManager,
            {} as PrayersManager,
            { trackEvent: vi.fn() } as unknown as TelemetryService,
            routes,
            new SingleConcurrentInteractionManager(),
            new DummyLogger(),
        );

    it('keeps the last valid chapter when the text is not a chapter from 1 to 150', () => {
        const psalms = createPsalms();

        psalms.setChapter('15');
        expect(psalms.chapter).toBe('15');
        psalms.setChapter('151');
        expect(psalms.chapter).toBe('15');
        psalms.setChapter('');
        expect(psalms.chapter).toBe('');

        psalms.setChapter('ק');
        psalms.setChapter('קנ');
        expect(psalms.chapter).toBe('קנ');
        psalms.setChapter('קנא');
        expect(psalms.chapter).toBe('קנ');
        psalms.setChapter('a');
        expect(psalms.chapter).toBe('קנ');
    });
});

describe('CompassViewModel', () => {
    /** Jerusalem's Old City is east of Tel Aviv. */
    const TEL_AVIV = { latitude: 32.08, longitude: 34.78 };

    function createCompass(position: typeof TEL_AVIV | undefined) {
        let onHeading: ((heading: number) => void) | undefined;
        const stop = vi.fn();
        const compassService: CompassService = {
            isSupported: true,
            watchHeading: vi.fn(async (callback: (heading: number) => void) => {
                onHeading = callback;
                return stop;
            }),
        };
        const permissions = { request: vi.fn(async () => 'granted'), check: vi.fn() } as unknown as PermissionsService;
        const location = { getCurrentPosition: async () => position } as unknown as LocationManager;
        const compass = new CompassViewModel(location, fakeSettings(), compassService, permissions, new DummyLogger());
        return { compass, compassService, stop, turnTo: (heading: number) => onHeading?.(heading) };
    }

    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

    it('runs only while active, and points the arrow to the Temple Mount', async () => {
        const { compass, compassService, stop, turnTo } = createCompass(TEL_AVIV);
        await settle();
        expect(compassService.watchHeading).not.toHaveBeenCalled();

        runInAction(() => (compass.isActive = true));
        await settle();
        expect(compassService.watchHeading).toHaveBeenCalledOnce();

        turnTo(0);
        // East-southeast of Tel Aviv: between 90° and 135°.
        expect(compass.angle).toBeGreaterThan(90);
        expect(compass.angle).toBeLessThan(135);

        runInAction(() => (compass.isActive = false));
        expect(stop).toHaveBeenCalledOnce();
        expect(compass.angle).toBeUndefined();
    });

    it('says to turn on location when there is no position', async () => {
        const { compass, compassService } = createCompass(undefined);

        runInAction(() => (compass.isActive = true));
        await settle();

        expect(compass.errorMessage).toBeTruthy();
        expect(compassService.watchHeading).not.toHaveBeenCalled();
    });

    it('is shown by the prayer direction page', () => {
        const compass = createCompass(TEL_AVIV).compass;
        const page = new PrayerDirectionViewModel(() => compass, routes, new SingleConcurrentInteractionManager(), new DummyLogger());
        expect(page.compass).toBe(compass);
    });
});

describe('CalendarViewModel', () => {
    const createCalendar = () =>
        new CalendarViewModel(
            {} as ZmanimManager,
            fakeSettings(),
            routes,
            new SingleConcurrentInteractionManager(),
            new DummyLogger(),
        );

    it('lists Adar I and Adar II in a leap year only', () => {
        const calendar = createCalendar();

        calendar.selectYear(5786);
        expect(calendar.monthOptions.map((m) => m.value)).toEqual([7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6]);

        calendar.selectYear(5787);
        expect(calendar.monthOptions.map((m) => m.value)).toEqual([7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6]);
        expect(calendar.monthOptions[6].title).toBe("אדר ב'");
    });

    it('moves Adar II to Adar when the year has no Adar II', () => {
        const calendar = createCalendar();
        calendar.selectYear(5787);
        calendar.selectMonth(13);

        calendar.selectYear(5786);
        expect(calendar.month).toBe(12);
    });

    it('stops at the ends of the year list', async () => {
        const calendar = createCalendar();
        calendar.selectYear(5799);
        calendar.selectMonth(6);
        expect(calendar.nextMonthCommand.canExecute()).toBe(false);

        calendar.selectMonth(5);
        expect(calendar.nextMonthCommand.canExecute()).toBe(true);
        await calendar.nextMonthCommand.execute();
        expect(calendar.month).toBe(6);
    });
});
