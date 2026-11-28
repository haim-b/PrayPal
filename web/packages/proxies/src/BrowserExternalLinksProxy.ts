import type { ExternalLinksService } from '@praypal/contracts';

/** Opens mail and web links. Capacitor hands both to the system apps. */
export class BrowserExternalLinksProxy implements ExternalLinksService {
    async openEmail(to: string, subject?: string): Promise<void> {
        const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
        window.location.href = `mailto:${to}${query}`;
    }

    async openUrl(url: string): Promise<void> {
        window.open(url, '_blank', 'noopener');
    }
}
