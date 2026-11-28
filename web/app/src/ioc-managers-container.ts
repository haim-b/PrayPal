/** Managers (singletons) and the cross-cutting infrastructure: event bus, logger, interaction managers. */
import type { Container } from 'inversify';
import EventBus from 'js-event-bus';
import { Logger } from 'logger-interface';
import { InteractionManager, SingleConcurrentInteractionManager } from 'mvvm-mobx';
import { MultipleConcurrentInteractionManager, NotificationsInteractionManager } from 'mvvm-lib-local';
import { TelemetryService } from '@praypal/contracts';
import { LocationManager } from './managers/location/LocationManager';
import { LocationManagerImpl } from './managers/location/LocationManagerImpl';
import { AppLogger } from './managers/logging/AppLogger';
import { PrayersManager } from './managers/prayers/PrayersManager';
import { PrayersManagerImpl } from './managers/prayers/PrayersManagerImpl';
import { SettingsManager } from './managers/settings/SettingsManager';
import { SettingsManagerImpl } from './managers/settings/SettingsManagerImpl';
import { ZmanimManager } from './managers/zmanim/ZmanimManager';
import { ZmanimManagerImpl } from './managers/zmanim/ZmanimManagerImpl';

export function registerManagers(container: Container): void {
    container.bind<EventBus>(EventBus).toConstantValue(new EventBus());
    container
        .bind<Logger>(Logger)
        .toDynamicValue((context) => new AppLogger(context.get<TelemetryService>(TelemetryService)))
        .inSingletonScope();

    // Each view model gets its own dialog manager; toasts share one.
    container
        .bind<InteractionManager>(InteractionManager)
        .toDynamicValue(() => new SingleConcurrentInteractionManager())
        .inTransientScope();
    container
        .bind<InteractionManager>(NotificationsInteractionManager)
        .to(MultipleConcurrentInteractionManager)
        .inSingletonScope();

    container.bind<SettingsManager>(SettingsManager).to(SettingsManagerImpl).inSingletonScope();
    container.bind<LocationManager>(LocationManager).to(LocationManagerImpl).inSingletonScope();
    container.bind<ZmanimManager>(ZmanimManager).to(ZmanimManagerImpl).inSingletonScope();
    container.bind<PrayersManager>(PrayersManager).to(PrayersManagerImpl).inSingletonScope();
}
