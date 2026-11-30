import * as Sentry from '@sentry/react';
import type { TelemetryService } from '@praypal/contracts';

/**
 * Starts Sentry. Call once at startup, before rendering. Besides what `SentryTelemetryProxy` reports, Sentry's default
 * integrations then catch uncaught errors and unhandled promise rejections anywhere in the app.
 */
export function initSentry(dsn: string, release?: string): void {
    Sentry.init({ dsn, release, environment: 'production' });
}

/**
 * Crash and usage reporting through Sentry (replaces AppCenter Crashes/Analytics). Needs `initSentry` first.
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
