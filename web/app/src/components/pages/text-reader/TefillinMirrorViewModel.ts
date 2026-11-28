import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { RelayCommand } from 'mvvm-mobx';
import { CameraService, PermissionsService } from '@praypal/contracts';
import { t } from '../../../i18n';

/** Why the camera didn't open, from the `getUserMedia` error's name. */
export type CameraFailure = 'denied' | 'busy' | 'unavailable';

export function classifyCameraError(error: unknown): CameraFailure {
    const name = error instanceof Error || error instanceof DOMException ? error.name : '';
    switch (name) {
        case 'NotAllowedError':
        case 'SecurityError':
        case 'PermissionDeniedError':
            return 'denied';
        // Another app has the camera, or the camera service failed for a moment: the Xamarin
        // "Fail to connect to camera service" crash (issue #49).
        case 'NotReadableError':
        case 'TrackStartError':
        case 'AbortError':
            return 'busy';
        default:
            return 'unavailable';
    }
}

const FAILURE_MESSAGE_KEYS: Readonly<Record<CameraFailure, string>> = {
    denied: 'CameraPermissionNeeded',
    busy: 'CameraBusy',
    unavailable: 'CameraNotSupported',
};

/** A busy camera is often free a moment later (as when the previous mirror is still closing), so it is tried once more. */
export const BUSY_RETRY_DELAY_MS = 700;

/**
 * The front camera as a mirror, for placing the head tefillin (`CameraPreviewViewModel.cs`). It turns on when the
 * mirror is shown, and the camera is released when it leaves the screen.
 */
@injectable()
export class TefillinMirrorViewModel implements ActiveAware {
    @observable isActive = false;
    @observable title = '';
    @observable.ref stream: MediaStream | undefined = undefined;
    @observable errorMessage: string | undefined = undefined;
    /** Whether trying again might help, so the view offers it. */
    @observable canRetry = false;

    readonly retryCommand: RelayCommand;

    /** Each activation; a camera that opens after its activation ended is closed at once. */
    private activation = 0;

    constructor(
        @inject(CameraService) private readonly cameraService: CameraService,
        @inject(PermissionsService) private readonly permissionsService: PermissionsService,
        @inject(Logger) private readonly logger: Logger,
    ) {
        this.retryCommand = new RelayCommand(() => this.turnOn());
        makeObservable(this);
        handleActiveAwareWithCallback(
            this,
            () => void this.turnOn(),
            () => this.turnOff(),
        );
    }

    get isOn(): boolean {
        return !!this.stream;
    }

    get isSupported(): boolean {
        return this.cameraService.isSupported;
    }

    @action setTitle(title: string): void {
        this.title = title;
    }

    private async turnOn(): Promise<void> {
        const activation = ++this.activation;

        if (!this.cameraService.isSupported) {
            return;
        }

        runInAction(() => {
            this.errorMessage = undefined;
            this.canRetry = false;
        });

        try {
            if ((await this.permissionsService.request('camera')) === 'denied') {
                runInAction(() => (this.errorMessage = t('CameraPermissionNeeded')));
                return;
            }

            const stream = await this.openWithRetry(activation);
            if (!stream) {
                return;
            }

            if (activation !== this.activation) {
                // Scrolled or navigated away while the camera was starting.
                stream.getTracks().forEach((track) => track.stop());
                return;
            }

            runInAction(() => (this.stream = stream));
        } catch (error) {
            if (activation !== this.activation) {
                return;
            }

            const failure = classifyCameraError(error);
            if (failure === 'unavailable') {
                this.logger.error('Failed to open the camera.', error instanceof Error ? error : undefined);
            } else {
                // Expected on a device: another app has the camera, or the user said no.
                this.logger.warn(`The camera didn't open (${failure}): ${String(error)}`);
            }

            runInAction(() => {
                this.errorMessage = t(FAILURE_MESSAGE_KEYS[failure]);
                this.canRetry = failure !== 'denied';
            });
        }
    }

    /** Opens the camera, trying once more after a short wait when it is busy. Undefined when the activation ended meanwhile. */
    private async openWithRetry(activation: number): Promise<MediaStream | undefined> {
        try {
            return await this.cameraService.openFrontCamera();
        } catch (error) {
            if (classifyCameraError(error) !== 'busy') {
                throw error;
            }

            await new Promise((resolve) => setTimeout(resolve, BUSY_RETRY_DELAY_MS));
            if (activation !== this.activation) {
                return undefined;
            }
            return await this.cameraService.openFrontCamera();
        }
    }

    @action private turnOff(): void {
        this.activation++;
        this.stream?.getTracks().forEach((track) => track.stop());
        this.stream = undefined;
    }
}
