export type PresentableViewModel = (() => unknown) | string | number | unknown

export function getViewModelInstance(input: (() => unknown) | string | number | unknown): unknown {
    if (typeof input === 'function') {
        return input();
    }

    return input;
}
