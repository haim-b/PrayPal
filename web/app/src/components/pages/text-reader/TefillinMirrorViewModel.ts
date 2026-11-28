import { inject, injectable } from 'inversify';
import { Logger } from 'logger-interface';
import { action, makeObservable, observable, runInAction } from 'mobx';
import { handleActiveAwareWithCallback, type ActiveAware } from 'mvvm-lib';
import { CameraService, PermissionsService } from '@praypal/contracts';
import { t } from '../../../i18n';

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

    /** Each activation; a camera that opens after its activation ended is closed at once. */
    private activation = 0;

    constructor(
        @inject(CameraService) private readonly cameraService: CameraService,
        @inject(PermissionsService) private readonly permissionsService: PermissionsService,
        @inject(Logger) private readonly logger: Logger,
    ) {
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

        runInAction(() => (this.errorMessage = undefined));

        try {
            if ((await this.permissionsService.request('camera')) === 'denied') {
                runInAction(() => (this.errorMessage = t('CameraPermissionNeeded')));
                return;
            }

            const stream = await this.cameraService.openFrontCamera();

            if (activation !== this.activation) {
                // Scrolled or navigated away while the camera was starting.
                stream.getTracks().forEach((track) => track.stop());
                return;
            }

            runInAction(() => (this.stream = stream));
        } catch (error) {
            this.logger.error('Failed to open the camera.', error instanceof Error ? error : undefined);
            runInAction(() => (this.errorMessage = t('CameraNotSupported')));
        }
    }

    @action private turnOff(): void {
        this.activation++;
        this.stream?.getTracks().forEach((track) => track.stop());
        this.stream = undefined;
    }
}
