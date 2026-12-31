import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { DummyLogger } from 'logger-interface';
import { SingleConcurrentInteractionManager } from 'mvvm-mobx';
import type { RoutesManager } from 'mvvm-lib-local';
import { runInAction } from 'mobx';
import {
    Gender,
    Nusach,
    Prayer,
    PrayingMode,
    type CameraService,
    type CompassReading,
    type CompassService,
    type Geoposition,
    type PermissionsService,
    type ScreenWakeService,
    type TelemetryService,
} from '@praypal/contracts';
import '../i18n';
import type { LocationManager } from '../managers/location/LocationManager';
import type { PrayersManager } from '../managers/prayers/PrayersManager';
import { DEFAULT_SETTINGS, type AppSettings, type SettingName } from '../managers/settings/app-settings';
import type { SettingsManager } from '../managers/settings/SettingsManager';
import type { ZmanimManager } from '../managers/zmanim/ZmanimManager';
import { ZmanimManagerImpl } from '../managers/zmanim/ZmanimManagerImpl';
import { MainViewModel } from './layout/MainViewModel';
import { CalendarViewModel } from './pages/calendar/CalendarViewModel';
import { CompassViewModel } from './pages/prayer-direction/CompassViewModel';
import { PrayerDirectionViewModel } from './pages/prayer-direction/PrayerDirectionViewModel';
import { PsalmsSelectionViewModel } from './pages/psalms/PsalmsSelectionViewModel';
import { getShmaMinutesLeft } from './common/ShmaReminder';
import { SummaryViewModel } from './pages/summary/SummaryViewModel';
import { PULL_THRESHOLD, pullOffset } from './common/PullToRefresh';
import { TextReaderViewModel } from './pages/text-reader/TextReaderViewModel';
import { UnitsViewModel } from './pages/units/UnitsViewModel';
import { BUSY_RETRY_DELAY_MS, classifyCameraError, TefillinMirrorViewModel } from './pages/text-reader/TefillinMirrorViewModel';
import { createJewishCalendar, type DayJewishInfo } from '@praypal/content';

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
            fakeSettings(),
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
        let onReading: ((reading: CompassReading) => void) | undefined;
        const stop = vi.fn();
        const compassService: CompassService = {
            isSupported: true,
            watchHeading: vi.fn(async (_position: Geoposition, callback: (reading: CompassReading) => void) => {
                onReading = callback;
                return stop;
            }),
        };
        const permissions = { request: vi.fn(async () => 'granted'), check: vi.fn() } as unknown as PermissionsService;
        const location = { getCurrentPosition: async () => position } as unknown as LocationManager;
        const compass = new CompassViewModel(location, fakeSettings(), compassService, permissions, new DummyLogger());
        return {
            compass,
            compassService,
            stop,
            turnTo: (heading: number, needsCalibration?: boolean) => onReading?.({ heading, needsCalibration }),
        };
    }

    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

    it('runs only while active, and points the arrow to the Temple Mount', async () => {
        const { compass, compassService, stop, turnTo } = createCompass(TEL_AVIV);
        await settle();
        expect(compassService.watchHeading).not.toHaveBeenCalled();

        runInAction(() => (compass.isActive = true));
        await settle();
        expect(compassService.watchHeading).toHaveBeenCalledOnce();
        expect(compassService.watchHeading).toHaveBeenCalledWith(TEL_AVIV, expect.any(Function));

        turnTo(0);
        // East-southeast of Tel Aviv: between 90° and 135°.
        expect(compass.angle).toBeGreaterThan(90);
        expect(compass.angle).toBeLessThan(135);

        runInAction(() => (compass.isActive = false));
        expect(stop).toHaveBeenCalledOnce();
        expect(compass.angle).toBeUndefined();
    });

    it('tells when the compass needs calibrating, only when the device says so (issue #60)', async () => {
        const { compass, turnTo } = createCompass(TEL_AVIV);
        runInAction(() => (compass.isActive = true));
        await settle();

        turnTo(10);
        expect(compass.needsCalibration).toBeUndefined();
        turnTo(10, true);
        expect(compass.needsCalibration).toBe(true);
        turnTo(10, false);
        expect(compass.needsCalibration).toBe(false);

        runInAction(() => (compass.isActive = false));
        expect(compass.needsCalibration).toBeUndefined();
    });

    it('offers to allow location when there is no position, and starts once allowed (issue #60)', async () => {
        let position: typeof TEL_AVIV | undefined;
        const settings = fakeSettings();
        const location = {
            getCurrentPosition: async () => position,
            forgetCached: vi.fn(),
        } as unknown as LocationManager;
        const permissions = {
            request: vi.fn(async (kind: string) => {
                if (kind === 'location') {
                    position = TEL_AVIV;
                }
                return 'granted';
            }),
            check: vi.fn(),
        } as unknown as PermissionsService;
        const compassService: CompassService = { isSupported: true, watchHeading: vi.fn(async () => vi.fn()) };
        const compass = new CompassViewModel(location, settings, compassService, permissions, new DummyLogger());

        runInAction(() => (compass.isActive = true));
        await settle();

        expect(compass.errorMessage).toBeTruthy();
        expect(compass.missingPermission).toBe('location');
        expect(compassService.watchHeading).not.toHaveBeenCalled();

        await compass.allowCommand.execute();
        await settle();

        expect(permissions.request).toHaveBeenCalledWith('location');
        expect(settings.get('useLocation')).toBe(true);
        expect(compass.errorMessage).toBeUndefined();
        expect(compass.missingPermission).toBeUndefined();
        expect(compassService.watchHeading).toHaveBeenCalledWith(TEL_AVIV, expect.any(Function));
    });

    it('offers to allow the motion sensors when they are not allowed (issue #60)', async () => {
        const permissions = { request: vi.fn(async () => 'denied'), check: vi.fn() } as unknown as PermissionsService;
        const location = { getCurrentPosition: async () => TEL_AVIV } as unknown as LocationManager;
        const compassService: CompassService = { isSupported: true, watchHeading: vi.fn(async () => vi.fn()) };
        const compass = new CompassViewModel(location, fakeSettings(), compassService, permissions, new DummyLogger());

        runInAction(() => (compass.isActive = true));
        await settle();

        expect(compass.missingPermission).toBe('motion');
        await compass.allowCommand.execute();
        expect(permissions.request).toHaveBeenLastCalledWith('motion');
        expect(compass.missingPermission).toBe('motion');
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

    // Issue #48: the Xamarin calendar kept showing today's times whichever day was selected.
    it("shows the selected day's details", async () => {
        const settings = fakeSettings();
        const zmanim = new ZmanimManagerImpl(
            { getCurrentPosition: async () => undefined, isTravelling: async () => false, forgetCached: () => {} },
            settings,
        );
        const calendar = new CalendarViewModel(zmanim, settings, routes, new SingleConcurrentInteractionManager(), new DummyLogger());
        calendar.selectYear(5786);
        calendar.selectMonth(10); // Tevet

        const show = async (day: number) => {
            await calendar.selectDayCommand.execute(calendar.days.find((d) => d.month === 10 && d.day === day)!);
            await vi.waitFor(() => expect(calendar.dayTimes.dateTitle).toContain(day === 1 ? 'א׳ טבת' : 'כ׳ טבת'));
            return calendar.dayTimes.items.map((item) => `${item.title}=${item.subtitle ?? ''}`);
        };

        const first = await show(1);
        const twentieth = await show(20);

        // Each day's own date line, occasion, daf and times.
        expect(first[0]).not.toEqual(twentieth[0]);
        expect(first.join()).toContain('חנוכה');
        expect(twentieth.join()).not.toContain('חנוכה');
        const times = (items: string[]) => items.filter((item) => /\d:\d\d/.test(item));
        expect(times(first)).not.toEqual(times(twentieth));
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

describe('SummaryViewModel', () => {
    const END_OF_SHMA = new Date(2026, 10, 29, 9, 0);

    const fakeZmanim = (): ZmanimManager => ({
        getPosition: async () => ({ position: { latitude: 31.78, longitude: 35.22 }, isDeviceLocation: true }),
        getDayInfo: async (_critical, now) =>
            ({ jewishCalendar: createJewishCalendar(now ?? new Date(), true) }) as DayJewishInfo,
        getMealDays: async () => undefined,
        getChanukahNights: async () => [],
        getShacharitInfo: async () => ({
            prayer: Prayer.Shacharit,
            start: new Date(2026, 10, 29, 6, 0),
            end: new Date(2026, 10, 29, 10, 0),
            endOfShma: END_OF_SHMA,
        }),
        getMinchaInfo: async () => undefined,
        getArvitInfo: async () => undefined,
        getUpcomingPrayers: async () => [],
        getCurrentPrayer: async () => undefined,
        getSunrise: async () => undefined,
        getSunset: async () => undefined,
        getAlot: async () => undefined,
        getShabbatTimes: async () => ({ start: undefined, end: undefined }),
        getKiddushLevanah: async () => undefined,
        getNightChatzot: async () => undefined,
    });

    let travelling = false;
    const location = {
        getCurrentPosition: async () => undefined,
        isTravelling: vi.fn(async () => travelling),
        forgetCached: vi.fn(),
    };

    const createSummary = (zmanim: Partial<ZmanimManager> = {}, settings = fakeSettings()) =>
        new SummaryViewModel(
            { ...fakeZmanim(), ...zmanim },
            settings,
            location,
            routes,
            { trackError: vi.fn(), trackEvent: vi.fn() } as TelemetryService,
            new SingleConcurrentInteractionManager(),
            new DummyLogger(),
        );

    const showAt = async (vm: SummaryViewModel, time: Date) => {
        vi.setSystemTime(time);
        runInAction(() => {
            vm.isActive = false;
            vm.groups = [];
        });
        runInAction(() => (vm.isActive = true));
        await vi.waitFor(() => expect(vm.groups.length).toBeGreaterThan(0));
    };

    it('lists Tfilat HaDerech only while travelling', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        try {
            const titles = (vm: SummaryViewModel) => vm.groups[0].items.map((item) => item.title);

            travelling = false;
            const still = createSummary();
            await showAt(still, new Date(2026, 10, 29, 12));
            expect(titles(still)).not.toContain('תפילת הדרך');

            travelling = true;
            const moving = createSummary();
            await showAt(moving, new Date(2026, 10, 29, 12));
            await vi.waitFor(() => expect(titles(moving)).toContain('תפילת הדרך'));
            expect(moving.groups[0].items.find((item) => item.title === 'תפילת הדרך')!.subtitle).toBe('בנסיעה');
        } finally {
            vi.useRealTimers();
            travelling = false;
        }
    });

    it('lists Kiddush Levanah under now while it may be said, by its name in the nusach (issues #58, #68)', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        try {
            const end = new Date(2026, 10, 24, 16, 28);
            const rows = (group: number) => (vm: SummaryViewModel) =>
                vm.groups[group].items.map((item) => [item.title, item.subtitle]);
            const nowRows = rows(0);

            const notNow = createSummary();
            await showAt(notNow, new Date(2026, 10, 17, 21));
            expect(nowRows(notNow).map(([title]) => title)).not.toContain('קידוש לבנה');

            const ashkenaz = createSummary({ getKiddushLevanah: async () => ({ start: new Date(2026, 10, 12, 22), end }) });
            await showAt(ashkenaz, new Date(2026, 10, 17, 21));
            const [, until] = nowRows(ashkenaz).find(([title]) => title === 'קידוש לבנה')!;
            expect(until).toMatch(/^עד יום שלישי .*16:28/);
            expect(rows(1)(ashkenaz).map(([title]) => title)).not.toContain('קידוש לבנה');

            const settings = fakeSettings();
            await settings.set('nusach', Nusach.EdotMizrach);
            const edot = createSummary({ getKiddushLevanah: async () => ({ start: new Date(2026, 10, 16, 22), end }) }, settings);
            await showAt(edot, new Date(2026, 10, 17, 21));
            expect(nowRows(edot).map(([title]) => title)).toContain('ברכת הלבנה');
        } finally {
            vi.useRealTimers();
        }
    });

    it("lists Kiddush Levanah between Arvit and bedtime Shma, and not in a woman's mode (issue #68)", async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        try {
            const night = new Date(2026, 10, 17, 21);
            const zmanim: Partial<ZmanimManager> = {
                getCurrentPrayer: async () => ({ prayer: Prayer.Arvit, start: night, end: new Date(2026, 10, 18, 5) }),
                getKiddushLevanah: async () => ({ start: new Date(2026, 10, 12, 22), end: new Date(2026, 10, 24, 16, 28) }),
            };
            const titlesFor = async (gender: Gender) => {
                const settings = fakeSettings();
                await settings.set('gender', gender);
                const vm = createSummary(zmanim, settings);
                await showAt(vm, night);
                return vm.groups[0].items.map((item) => item.title);
            };

            for (const gender of [Gender.Both, Gender.Male]) {
                expect(await titlesFor(gender)).toEqual(['ערבית', 'קידוש לבנה', 'קריאת שמע על המיטה', 'ברכת המזון']);
            }
            expect(await titlesFor(Gender.Female)).toEqual(['ערבית', 'קריאת שמע על המיטה', 'ברכת המזון']);
        } finally {
            vi.useRealTimers();
        }
    });

    it('shows dawn and the times of Shabbat by the chosen opinions (issue #69)', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        try {
            const settings = fakeSettings();
            const zmanim = new ZmanimManagerImpl(location, settings);
            const minutes = async () => {
                const vm = createSummary(
                    {
                        getAlot: (date) => zmanim.getAlot(date),
                        getSunrise: (date) => zmanim.getSunrise(date),
                        getShabbatTimes: (now) => zmanim.getShabbatTimes(now),
                    },
                    settings,
                );
                await showAt(vm, new Date(2026, 10, 17, 12));
                return ['עלות השחר', 'כניסת שבת', 'צאת שבת'].map((title) => {
                    const row = vm.groups.flatMap((group) => group.items).find((item) => item.title === title)!;
                    const [h, m] = row.subtitle!.match(/\d+/g)!.map(Number);
                    return h * 60 + m;
                });
            };

            const before = await minutes();
            await settings.set('alot', '90min');
            await settings.set('candleLightingMinutes', 40);
            await settings.set('shabbatEnd', '72min');
            const after = await minutes();

            expect(after[0]).toBeLessThan(before[0]);
            expect(before[1] - after[1]).toBe(22);
            expect(after[2]).toBeGreaterThan(before[2] + 30);
        } finally {
            vi.useRealTimers();
        }
    });

    it('refreshes on demand with a fresh location', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        try {
            const vm = createSummary();
            await showAt(vm, new Date(2026, 10, 29, 12));
            const before = vm.groups;
            location.forgetCached.mockClear();

            await vm.refreshCommand.execute();

            expect(location.forgetCached).toHaveBeenCalledTimes(1);
            expect(vm.groups).not.toBe(before);
        } finally {
            vi.useRealTimers();
        }
    });

    it('counts the minutes only within the last 15', () => {
        expect(getShmaMinutesLeft(END_OF_SHMA, new Date(2026, 10, 29, 8, 44))).toBeUndefined();
        expect(getShmaMinutesLeft(END_OF_SHMA, new Date(2026, 10, 29, 8, 45))).toBe(15);
        expect(getShmaMinutesLeft(END_OF_SHMA, new Date(2026, 10, 29, 8, 59, 30))).toBe(1);
        expect(getShmaMinutesLeft(END_OF_SHMA, END_OF_SHMA)).toBeUndefined();
        expect(getShmaMinutesLeft(undefined, END_OF_SHMA)).toBeUndefined();
    });

    it('shows the notice near the end of Shma until dismissed', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        try {
            const vm = createSummary();

            await showAt(vm, new Date(2026, 10, 29, 8, 30));
            expect(vm.shmaNotice).toBeUndefined();

            await showAt(vm, new Date(2026, 10, 29, 8, 50));
            await vi.waitFor(() => expect(vm.shmaNotice).toContain('10'));

            await vm.dismissShmaNoticeCommand.execute();
            expect(vm.shmaNotice).toBeUndefined();

            await showAt(vm, new Date(2026, 10, 29, 8, 55));
            expect(vm.shmaNotice).toBeUndefined();
        } finally {
            vi.useRealTimers();
        }
    });
});

describe('pull to refresh', () => {
    it('follows half the finger, up to a cap, and only downwards', () => {
        expect(pullOffset(-40)).toBe(0);
        expect(pullOffset(40)).toBe(20);
        expect(pullOffset(2 * PULL_THRESHOLD)).toBe(PULL_THRESHOLD);
        expect(pullOffset(1000)).toBeLessThan(2 * PULL_THRESHOLD);
    });
});

describe('TextReaderViewModel', () => {
    const END_OF_SHMA = new Date(2026, 10, 29, 9, 0);

    function createReader(textName: string, generate?: PrayersManager['generate'], settings = fakeSettings()) {
        const screenWake: ScreenWakeService = { isSupported: true, keepOn: vi.fn(async () => {}), allowSleep: vi.fn(async () => {}) };
        const prayers: PrayersManager = {
            hasText: () => true,
            generate:
                generate ??
                (async () => ({ document: { title: 'שחרית', hasGroups: false, sections: [] }, failed: false, day: {} as DayJewishInfo })),
            getContentContext: async () => {
                throw new Error('unused');
            },
        };
        const interactionManager = new SingleConcurrentInteractionManager();
        const zmanim = {
            getShacharitInfo: vi.fn(async () => ({
                prayer: Prayer.Shacharit,
                start: new Date(2026, 10, 29, 6, 0),
                end: new Date(2026, 10, 29, 10, 0),
                endOfShma: END_OF_SHMA,
            })),
        } as unknown as ZmanimManager;
        const reader = new TextReaderViewModel(
            prayers,
            settings,
            () => ({}) as TefillinMirrorViewModel,
            () => ({}) as CompassViewModel,
            new SingleConcurrentInteractionManager(),
            screenWake,
            zmanim,
            routes,
            interactionManager,
            new DummyLogger(),
        );
        reader.setRouteParams({ textName });
        return { reader, screenWake, zmanim, interactionManager };
    }

    describe('around the change of day', () => {
        const SHVAT = 11;
        /** The Jewish day `jewishDay` of Shvat 5787 (which falls in early 2027). */
        const shvat = (jewishDay: number) => {
            for (let d = 1; ; d++) {
                const jc = createJewishCalendar(new Date(2027, 0, d, 12), true);
                if (jc.getJewishMonth() === SHVAT && jc.getJewishDayOfMonth() === jewishDay) {
                    return { jewishCalendar: jc } as DayJewishInfo;
                }
            }
        };
        // 30 Shvat is the first day of Rosh Chodesh Adar.
        const erev = shvat(29);
        const roshChodesh = shvat(30);

        const generator = (askFirst: boolean) =>
            vi.fn<PrayersManager['generate']>(async (_name, _param, chosen) => ({
                document: { title: chosen === erev ? 'ערב' : 'ראש חודש', hasGroups: false, sections: [] },
                failed: false,
                day: chosen ?? roshChodesh,
                dayQuestion: !chosen && askFirst ? { kind: 'mealStart', days: [erev, roshChodesh] } : undefined,
            }));

        it('asks when the meal started, and builds the text for the answer', async () => {
            const generate = generator(true);
            const { reader, interactionManager } = createReader('BirkatHamazon', generate);
            runInAction(() => (reader.isActive = true));

            await vi.waitFor(() => expect(interactionManager.interactionRequest).toBeTruthy());
            const request = interactionManager.interactionRequest!;
            expect(request.title).toBe('מתי התחילה הסעודה?');
            expect(request.responses!.map((r) => r.title)).toEqual([
                expect.stringMatching(/^לפני השקיעה \(.*שבט[^,]*\)$/),
                expect.stringMatching(/^אחרי השקיעה \(.*שבט.*, ראש חודש\)$/),
            ]);

            interactionManager.respond('earlier');
            await vi.waitFor(() => expect(reader.document?.title).toBe('ערב'));
            expect(generate).toHaveBeenLastCalledWith('BirkatHamazon', undefined, erev);
            runInAction(() => (reader.isActive = false));
        });

        it("keeps the later day when the dialog is closed", async () => {
            const generate = generator(true);
            const { reader, interactionManager } = createReader('BirkatHamazon', generate);
            runInAction(() => (reader.isActive = true));

            await vi.waitFor(() => expect(interactionManager.interactionRequest).toBeTruthy());
            interactionManager.respond(interactionManager.interactionRequest!.cancelActionId);
            await vi.waitFor(() => expect(reader.document?.title).toBe('ראש חודש'));
            expect(generate).toHaveBeenCalledTimes(1);
            runInAction(() => (reader.isActive = false));
        });

        it("doesn't ask when both days give the same text", async () => {
            const generate = generator(false);
            const { reader, interactionManager } = createReader('BirkatHamazon', generate);
            runInAction(() => (reader.isActive = true));

            await vi.waitFor(() => expect(reader.document?.title).toBe('ראש חודש'));
            expect(interactionManager.interactionRequest).toBeFalsy();
            runInAction(() => (reader.isActive = false));
        });
    });

    it('prays in the chosen mode, kept for the next prayer (issue #70)', async () => {
        const settings = fakeSettings();
        const paragraph = { content: [], isCollapsible: false, isExpanded: true, isLtr: false, isTextStretched: false };
        const generate = vi.fn<PrayersManager['generate']>(async () => ({
            document: {
                hasGroups: true,
                sections: [
                    { title: settings.get('isInMourningHouse') ? 'בית האבל' : 'תחנון', paragraphs: [paragraph] },
                    { title: 'קדיש', paragraphs: [{ ...paragraph, part: 'kadish' }] },
                ],
            },
            failed: false,
            day: {} as DayJewishInfo,
        }));
        const { reader } = createReader('Mincha', generate, settings);
        const titles = () => reader.jumpTargets.map((target) => target.title);
        runInAction(() => (reader.isActive = true));
        await vi.waitFor(() => expect(titles()).toEqual(['תחנון', 'קדיש']));

        // The mode shows the same text in another way; a mourner's house has another text.
        reader.setPrayingMode(PrayingMode.Alone);
        expect(titles()).toEqual(['תחנון']);
        expect(reader.sections).toHaveLength(1);
        expect(generate).toHaveBeenCalledTimes(1);

        reader.setIsInMourningHouse(true);
        await vi.waitFor(() => expect(titles()).toEqual(['בית האבל']));
        expect(generate).toHaveBeenCalledTimes(2);

        // Whether the Kadish Yatom is open is kept too, in all the modes.
        expect(reader.isKadishYatomOpen).toBe(false);
        reader.setKadishYatomOpen(true);
        reader.setPrayingMode(PrayingMode.Chazan);
        expect(reader.isKadishYatomOpen).toBe(true);
        reader.setPrayingMode(PrayingMode.Alone);

        const next = createReader('Arvit', generate, settings).reader;
        expect([next.hasPrayingModes, next.prayingMode, next.isInMourningHouse]).toEqual([true, PrayingMode.Alone, true]);
        expect(next.isKadishYatomOpen).toBe(true);
        expect(createReader('BirkatHamazon', generate, settings).reader.hasPrayingModes).toBe(false);
        runInAction(() => (reader.isActive = false));
    });

    it('shows each Amida as the repetition or the silent prayer, on its own (issue #61)', () => {
        const { reader } = createReader('Shacharit');
        expect([...reader.repetitionSections]).toEqual([]);

        // On a day with Musaf there are two.
        reader.setRepetition(3, true);
        reader.setRepetition(8, true);
        expect([...reader.repetitionSections]).toEqual([3, 8]);

        reader.setRepetition(3, false);
        expect([...reader.repetitionSections]).toEqual([8]);
    });

    it('scrolls by itself at a speed that is kept, until the text is left (issue #62)', () => {
        const settings = fakeSettings();
        const { reader } = createReader('Shacharit', undefined, settings);
        runInAction(() => (reader.isActive = true));
        expect(reader.isAutoScrolling).toBe(false);

        reader.setAutoScrolling(true);
        reader.changeAutoScrollSpeed(1);
        expect(reader.autoScrollSpeed).toBe(DEFAULT_SETTINGS.autoScrollSpeed + 1);
        expect(createReader('Mincha', undefined, settings).reader.autoScrollSpeed).toBe(reader.autoScrollSpeed);

        reader.changeAutoScrollSpeed(100);
        expect(reader.canScrollFaster).toBe(false);
        reader.changeAutoScrollSpeed(-100);
        expect(reader.autoScrollSpeed).toBe(1);
        expect(reader.canScrollSlower).toBe(false);

        runInAction(() => (reader.isActive = false));
        expect(reader.isAutoScrolling).toBe(false);
    });

    it('shows a pinched size in every text, once it was chosen (issue #66)', async () => {
        const settings = fakeSettings();
        const open = () => createReader('Mincha', undefined, settings).reader;
        const regular = open();
        expect([regular.canPinchTextSize, regular.textSize]).toEqual([false, 18]);

        await settings.set('useLargeFont', true);
        expect(open().textSize).toBe(22);

        // It starts from the size there was.
        await settings.set('usePinchTextSize', true);
        const reader = open();
        expect([reader.canPinchTextSize, reader.textSize]).toEqual([true, 22]);

        reader.setTextSize(31);
        expect(settings.get('pinchedTextSize')).toBe(0);
        reader.saveTextSize();
        expect(open().textSize).toBe(31);

        // The fixed sizes are as they were.
        await settings.set('usePinchTextSize', false);
        expect(open().textSize).toBe(22);
    });

    it('keeps the screen on only while a text is shown', async () => {
        const { reader, screenWake } = createReader('Shacharit');
        expect(screenWake.keepOn).not.toHaveBeenCalled();

        runInAction(() => (reader.isActive = true));
        expect(screenWake.keepOn).toHaveBeenCalledTimes(1);
        expect(screenWake.allowSleep).not.toHaveBeenCalled();

        runInAction(() => (reader.isActive = false));
        expect(screenWake.allowSleep).toHaveBeenCalledTimes(1);
    });

    it('warns in Shacharit that the time for Shma is about to end, until dismissed (issue #63)', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        try {
            vi.setSystemTime(new Date(2026, 10, 29, 8, 30));
            const { reader } = createReader('Shacharit');
            runInAction(() => (reader.isActive = true));
            await vi.waitFor(() => expect(reader.shmaReminder.notice).toBeUndefined());

            // Checked again every minute.
            vi.setSystemTime(new Date(2026, 10, 29, 8, 50));
            await vi.advanceTimersByTimeAsync(60 * 1000);
            expect(reader.shmaReminder.notice).toContain('10');

            reader.shmaReminder.dismiss();
            await vi.advanceTimersByTimeAsync(60 * 1000);
            expect(reader.shmaReminder.notice).toBeUndefined();

            runInAction(() => (reader.isActive = false));
        } finally {
            vi.useRealTimers();
        }
    });

    it('warns at once even when told which text it shows only after it is shown', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        try {
            vi.setSystemTime(new Date(2026, 10, 29, 8, 50));
            const { reader } = createReader('');
            runInAction(() => (reader.isActive = true));
            reader.setRouteParams({ textName: 'Shacharit' });

            await vi.waitFor(() => expect(reader.shmaReminder.notice).toContain('10'));
            runInAction(() => (reader.isActive = false));
        } finally {
            vi.useRealTimers();
        }
    });

    it("doesn't check the time for Shma in other texts", async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        try {
            vi.setSystemTime(new Date(2026, 10, 29, 8, 50));
            const { reader, zmanim } = createReader('Mincha');
            runInAction(() => (reader.isActive = true));
            await vi.advanceTimersByTimeAsync(60 * 1000);

            expect(zmanim.getShacharitInfo).not.toHaveBeenCalled();
            expect(reader.shmaReminder.notice).toBeUndefined();
            runInAction(() => (reader.isActive = false));
        } finally {
            vi.useRealTimers();
        }
    });
});

describe('TefillinMirrorViewModel', () => {
    const domError = (name: string) => Object.assign(new Error(name), { name });
    const fakeStream = () => ({ getTracks: () => [{ stop: vi.fn() }] }) as unknown as MediaStream;

    function createMirror(results: (MediaStream | Error)[], permission: 'granted' | 'denied' = 'granted') {
        const camera: CameraService = {
            isSupported: true,
            openFrontCamera: vi.fn(async () => {
                const next = results.shift();
                if (!next || next instanceof Error) {
                    throw next ?? domError('NotFoundError');
                }
                return next;
            }),
        };
        const permissions: PermissionsService = { check: async () => permission, request: async () => permission };
        const mirror = new TefillinMirrorViewModel(camera, permissions, new DummyLogger());
        return { mirror, camera };
    }

    it('tells denied, busy and missing cameras apart', () => {
        expect(classifyCameraError(domError('NotAllowedError'))).toBe('denied');
        expect(classifyCameraError(domError('NotReadableError'))).toBe('busy');
        expect(classifyCameraError(domError('AbortError'))).toBe('busy');
        expect(classifyCameraError(domError('NotFoundError'))).toBe('unavailable');
        expect(classifyCameraError('weird')).toBe('unavailable');
    });

    it('tries a busy camera once more before giving up', async () => {
        vi.useFakeTimers();
        try {
            const stream = fakeStream();
            const { mirror, camera } = createMirror([domError('NotReadableError'), stream]);

            runInAction(() => (mirror.isActive = true));
            await vi.advanceTimersByTimeAsync(BUSY_RETRY_DELAY_MS);

            expect(camera.openFrontCamera).toHaveBeenCalledTimes(2);
            expect(mirror.stream).toBe(stream);
            expect(mirror.errorMessage).toBeUndefined();
        } finally {
            vi.useRealTimers();
        }
    });

    it('says the camera is busy and offers to try again', async () => {
        vi.useFakeTimers();
        try {
            const stream = fakeStream();
            const { mirror } = createMirror([domError('NotReadableError'), domError('NotReadableError'), stream]);

            runInAction(() => (mirror.isActive = true));
            await vi.advanceTimersByTimeAsync(BUSY_RETRY_DELAY_MS);

            expect(mirror.errorMessage).toContain('אפליקציה אחרת');
            expect(mirror.canRetry).toBe(true);

            await mirror.retryCommand.execute();
            expect(mirror.stream).toBe(stream);
            expect(mirror.errorMessage).toBeUndefined();
            expect(mirror.canRetry).toBe(false);
        } finally {
            vi.useRealTimers();
        }
    });

    it('asks for the permission, without a retry, when the camera is refused', async () => {
        const { mirror } = createMirror([domError('NotAllowedError')]);

        // The retry command awaits the whole attempt, so nothing here depends on timing.
        await mirror.retryCommand.execute();
        expect(mirror.errorMessage).toBe('כדי להציג את המראה יש לאפשר גישה למצלמה.');
        expect(mirror.canRetry).toBe(false);
    });
});

describe('UnitsViewModel', () => {
    const create = (stored: Record<string, string> = {}) => {
        const saved: Record<string, string> = {};
        const settings: SettingsManager = {
            ...fakeSettings(),
            getValue: async (key) => stored[key],
            setValue: async (key, value) => {
                saved[key] = value;
            },
        };
        const vm = new UnitsViewModel(settings, routes, new SingleConcurrentInteractionManager(), new DummyLogger());
        return { vm, saved };
    };
    const amountOf = (vm: UnitsViewModel, key: string) => vm.rows.find((row) => row.unit.key === key)?.amount;

    it('starts from one amah, and shows it in every unit of length', () => {
        const { vm } = create();
        expect(vm.unit.key).toBe('amah');
        expect(amountOf(vm, 'tefach')).toBe('6');
        expect(amountOf(vm, 'cm')).toBe('48');
        expect(vm.traditionalRows.length + vm.modernRows.length).toBe(vm.rows.length);
    });

    it('converts from a tapped unit, keeping the amount', () => {
        const { vm } = create();
        vm.convertFrom('cm');
        expect(vm.unit.key).toBe('cm');
        expect(vm.amountText).toBe('48');
        expect(amountOf(vm, 'amah')).toBe('1');
    });

    it('shows nothing for an amount that is not a number, and says so', () => {
        const { vm } = create();
        vm.setAmountText('abc');
        expect(vm.isAmountValid).toBe(false);
        expect(amountOf(vm, 'cm')).toBe('');
        vm.setAmountText('');
        expect(vm.isAmountValid).toBe(true);
    });

    it('remembers the opinion and the category', async () => {
        const { vm, saved } = create();
        vm.setOpinion('chazonIsh');
        expect(amountOf(vm, 'cm')).toBe('57.6');
        vm.setCategory('volume');
        expect(vm.unit.key).toBe('reviit');
        expect(amountOf(vm, 'cc')).toBe('150');
        expect(saved).toEqual({ UnitsOpinion: 'chazonIsh', UnitsCategory: 'volume' });

        const restored = create(saved).vm;
        await vi.waitFor(() => expect(restored.category).toBe('volume'));
        expect(restored.opinion).toBe('chazonIsh');
    });
});
