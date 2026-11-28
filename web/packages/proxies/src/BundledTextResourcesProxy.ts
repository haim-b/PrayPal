import { isTextResourceName, textResourceLoaders } from '@praypal/content';
import type { TextResourcesService } from '@praypal/contracts';

/** Text resources bundled with the app. Each file is its own chunk and loads on first use. */
export class BundledTextResourcesProxy implements TextResourcesService {
    private readonly loaded = new Map<string, Promise<Readonly<Record<string, string>>>>();

    load(name: string): Promise<Readonly<Record<string, string>>> {
        if (!isTextResourceName(name)) {
            return Promise.reject(new Error(`Unknown text resource: ${name}`));
        }

        let result = this.loaded.get(name);
        if (!result) {
            result = textResourceLoaders[name]().then((module) => module.default);
            // Let a failed load be retried.
            result.catch(() => this.loaded.delete(name));
            this.loaded.set(name, result);
        }
        return result;
    }
}
