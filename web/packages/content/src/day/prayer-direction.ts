import type { Geoposition } from '@praypal/contracts';

const RAD = Math.PI / 180;

/**
 * The Foundation Stone (אבן השתייה), under the Dome of the Rock: the place of the Holy of Holies, which the prayer
 * faces. The Xamarin app aimed about 85 m west of it, which matters near Jerusalem (issue #60).
 */
export const HAR_HABAYIT: Geoposition = { latitude: 31.77806, longitude: 35.23528 };

/**
 * The initial great-circle bearing from `position` to the Temple Mount, in degrees clockwise from true north, 0 to
 * 360 (`PrayerDirectionViewModel.CalculateBearing`).
 */
export function getBearingToHarHabayit(position: Geoposition): number {
    const lat = position.latitude * RAD;
    const targetLat = HAR_HABAYIT.latitude * RAD;
    const deltaLon = (HAR_HABAYIT.longitude - position.longitude) * RAD;

    const y = Math.sin(deltaLon) * Math.cos(targetLat);
    const x = Math.cos(lat) * Math.sin(targetLat) - Math.sin(lat) * Math.cos(targetLat) * Math.cos(deltaLon);

    const bearing = Math.atan2(y, x) / RAD;
    return bearing < 0 ? 360 + bearing : bearing;
}
