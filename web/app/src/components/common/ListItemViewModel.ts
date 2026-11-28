import type { Command } from 'mvvm-mobx';

/**
 * A row of a list (`ItemViewModel.cs` and `PrayerItemViewModel.cs`). Not injectable: the parent creates the rows, and
 * a row that opens something shares the parent's command, with its own parameter.
 */
export class ListItemViewModel<TParameter = unknown> {
    constructor(
        readonly title: string,
        readonly subtitle?: string,
        readonly command?: Command<TParameter>,
        readonly parameter?: TParameter,
    ) {}

    /** A row that only shows information. */
    static info(title: string, subtitle?: string): ListItemViewModel {
        return new ListItemViewModel(title, subtitle);
    }

    /** A row that runs `command` with `parameter`. */
    static action<T>(title: string, subtitle: string | undefined, command: Command<T>, parameter: T): ListItemViewModel {
        return new ListItemViewModel<T>(title, subtitle, command, parameter) as unknown as ListItemViewModel;
    }
}

/** A titled group of rows (`SummaryViewItem.cs`). */
export class ListGroupViewModel {
    constructor(
        readonly title: string,
        readonly items: readonly ListItemViewModel[],
    ) {}
}
