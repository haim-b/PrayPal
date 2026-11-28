import type { Logger } from 'logger-interface';
import type { TelemetryService } from '@praypal/contracts';

/** Writes to the console, and reports errors to telemetry (Serilog + AppCenter crashes in the Xamarin app). */
export class AppLogger implements Logger {
    constructor(private readonly telemetry: TelemetryService) {}

    debug(message: string): void {
        console.debug(message);
    }

    info(message: string): void {
        console.info(message);
    }

    warn(message: string): void {
        console.warn(message);
    }

    error(message: string, exception?: Error): void {
        console.error(message, exception ?? '');
        try {
            this.telemetry.trackError(exception ?? new Error(message), exception ? { message } : undefined);
        } catch {
            // Reporting must never break the app.
        }
    }
}
