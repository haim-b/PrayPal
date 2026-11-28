import { ServiceIdentifier } from 'inversify';

const factoryCache = new Map<string, ServiceIdentifier>();

export function factory(serviceIdentifier: ServiceIdentifier) {
    const serviceName = typeof serviceIdentifier === 'function' ? serviceIdentifier.name : String(serviceIdentifier);

    if (!factoryCache.has(serviceName)) {
        factoryCache.set(serviceName, serviceIdentifier);
    }

    return `inversify::Factory<${serviceName}>`;
}

export function isFactoryToken(value: unknown): value is string {
    return typeof value === 'string' && value.startsWith('inversify::Factory<');
}

export function extractServiceIdentifierFromFactoryToken(token: string): ServiceIdentifier {
    const match = token.match(/^inversify::Factory<(.+)>$/);
    if (!match) {
        throw new Error(`Invalid factory token: ${token}`);
    }

    if (!factoryCache.has(match[1])) {
        throw new Error(`Unknown factory service identifier: ${match[1]}`);
    }

    return factoryCache.get(match[1])!;
}