import { plainToClass, ClassConstructor } from 'class-transformer';
import { validateSync } from 'class-validator';


export function validateWithClassValidator<T extends object>(value: unknown, type: ClassConstructor<T>, property: keyof T, context?: Partial<T>): string | null {
    const model = { [property]: value };

    if (context) {
        Object.assign(model, context);
    }

    const instance = plainToClass(type, model);

    try {
        const errors = validateSync(instance);

        const constraints = errors.find(error => error.property === property)?.constraints ?? {};

        if ('isNotEmpty' in constraints) {
            return constraints.isNotEmpty;
        }

        return Object.values(constraints)[0] ?? null;
    }
    catch (error) {
        const thrown = error as { property?: unknown, message?: string };
        if ('property' in thrown && thrown.property !== property) {
            return null;
        }

        // We use ValidateIf in a different way than intended - for cross-properties validation, so we need to use exceptions for that:
        return thrown.message ?? null;
    }
}
