import type { Geoposition } from '@praypal/contracts';

const RAD = Math.PI / 180;
const WESTERN_WALL_LONGITUDE_IN_RADIANS = 0.61495777349455427;
const HAR_HABAYIT_SIN_LATITUDE = 0.52663443617369671836901193348503;
const HAR_HABAYIT_COS_LATITUDE = 0.85009186011631269903564888101303;

/**
 * The initial great-circle bearing from `position` to the Temple Mount, in degrees clockwise from north, 0 to 360
 * (`PrayerDirectionViewModel.CalculateBearing`).
 */
export function getBearingToHarHabayit(position: Geoposition): number {
    const lat = position.latitude * RAD;
    const lon = position.longitude * RAD;
    const deltaLon = WESTERN_WALL_LONGITUDE_IN_RADIANS - lon;

    const y = Math.sin(deltaLon) * HAR_HABAYIT_COS_LATITUDE;
    const x = Math.cos(lat) * HAR_HABAYIT_SIN_LATITUDE - Math.sin(lat) * HAR_HABAYIT_COS_LATITUDE * Math.cos(deltaLon);

    const bearing = Math.atan2(y, x) / RAD;
    return bearing < 0 ? 360 + bearing : bearing;
}
