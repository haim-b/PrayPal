import * as Sentry from '@sentry/react';
import type { TelemetryService } from '@praypal/contracts';

/**
 * Crash and usage reporting through Sentry (replaces AppCenter Crashes/Analytics).
 * Sentry itself is initialised at startup (Phase 6); until then these calls do nothing.
 * Events become breadcrumbs, so they show up alongside the next error report.
 */
export class SentryTelemetryProxy implements TelemetryService {
    trackError(error: Error, context?: Record<string, unknown>): void {
        Sentry.captureException(error, context ? { extra: context } : undefined);
    }

    trackEvent(name: string, properties?: Record<string, string>): void {
        Sentry.addBreadcrumb({ category: 'event', message: name, data: properties, level: 'info' });
    }
}

/** Telemetry for development builds: writes to the console only. */
export class ConsoleTelemetryProxy implements TelemetryService {
    trackError(error: Error, context?: Record<string, unknown>): void {
        console.error('[telemetry]', error, context ?? '');
    }

    trackEvent(name: string, properties?: Record<string, string>): void {
        console.info('[telemetry]', name, properties ?? '');
    }
}
