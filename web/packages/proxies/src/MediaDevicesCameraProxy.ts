import type { CameraService } from '@praypal/contracts';

/** The front camera through `getUserMedia`; works in browsers and in the Capacitor WebViews. */
export class MediaDevicesCameraProxy implements CameraService {
    readonly isSupported: boolean = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

    openFrontCamera(): Promise<MediaStream> {
        if (!this.isSupported) {
            return Promise.reject(new Error('The camera is not supported.'));
        }

        return navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    }
}
