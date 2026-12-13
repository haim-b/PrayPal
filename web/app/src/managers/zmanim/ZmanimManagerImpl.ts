import { inject, injectable } from 'inversify';
import { DayCritical, type Geoposition, type PrayerInfo } from '@praypal/contracts';
import {
    JERUSALEM,
    createZmanimCalendar,
    getArvitInfo,
    getCandleLighting,
    getChanukahNights,
    getCurrentPrayer,
    getDayInfo,
    getKiddushLevanahNow,
    getMealDays,
    getMinchaInfo,
    getNightChatzot,
    getShacharitInfo,
    getSunrise,
    getSunset,
    getUpcomingPrayers,
    type DayChoice,
    type DayJewishInfo,
    type KiddushLevanahTime,
} from '@praypal/content';
import { LocationManager } from '../location/LocationManager';
import { SettingsManager } from '../settings/SettingsManager';
import type { ZmanimManager } from './ZmanimManager';

@injectable()
export class ZmanimManagerImpl implements ZmanimManager {
    constructor(
        @inject(LocationManager) private readonly locationManager: LocationManager,
        @inject(SettingsManager) private readonly settingsManager: SettingsManager,
    ) {}

    async getPosition(): Promise<{ position: Geoposition; isDeviceLocation: boolean }> {
        const position = await this.locationManager.getCurrentPosition();
        return position ? { position, isDeviceLocation: true } : { position: JERUSALEM, isDeviceLocation: false };
    }

    async getDayInfo(dayCritical: DayCritical = DayCritical.None, now: Date = new Date()): Promise<DayJewishInfo> {
        return getDayInfo(now, await this.position(), this.isInIsrael(), dayCritical);
    }

    async getMealDays(now: Date = new Date()): Promise<DayChoice | undefined> {
        return getMealDays(now, await this.position(), this.isInIsrael());
    }

    async getChanukahNights(now: Date = new Date()): Promise<DayJewishInfo[]> {
        return getChanukahNights(now, await this.position(), this.isInIsrael());
    }

    async getShacharitInfo(date: Date = new Date()): Promise<PrayerInfo | undefined> {
        return getShacharitInfo(date, await this.position(), this.method());
    }

    async getMinchaInfo(date: Date = new Date()): Promise<PrayerInfo | undefined> {
        return getMinchaInfo(date, await this.position());
    }

    async getArvitInfo(date: Date = new Date()): Promise<PrayerInfo | undefined> {
        return getArvitInfo(date, await this.position());
    }

    async getUpcomingPrayers(now: Date = new Date()): Promise<PrayerInfo[]> {
        return getUpcomingPrayers(now, await this.position(), this.method());
    }

    async getCurrentPrayer(now: Date = new Date()): Promise<PrayerInfo | undefined> {
        return getCurrentPrayer(now, await this.position(), this.method());
    }

    async getSunrise(date: Date = new Date()): Promise<Date | undefined> {
        return getSunrise(createZmanimCalendar(date, await this.position()));
    }

    async getSunset(date: Date = new Date()): Promise<Date | undefined> {
        return getSunset(createZmanimCalendar(date, await this.position()));
    }

    async getCandleLighting(now: Date = new Date()): Promise<Date | undefined> {
        return getCandleLighting(now, await this.position(), this.isInIsrael());
    }

    async getNightChatzot(fallBackToCivilMidnight: boolean, date: Date = new Date()): Promise<Date | undefined> {
        return getNightChatzot(date, await this.position(), fallBackToCivilMidnight);
    }

    async getKiddushLevanah(now: Date = new Date()): Promise<KiddushLevanahTime | undefined> {
        return getKiddushLevanahNow(now, await this.position(), this.settingsManager.get('nusach'), this.isInIsrael());
    }

    private async position(): Promise<Geoposition> {
        return (await this.getPosition()).position;
    }

    private isInIsrael(): boolean {
        return this.settingsManager.get('isInIsrael');
    }

    private method() {
        return this.settingsManager.get('timeCalcMethod');
    }
}
