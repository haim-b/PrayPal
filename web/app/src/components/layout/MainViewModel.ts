import { inject, injectable } from 'inversify';
import { RelayCommand } from 'mvvm-mobx';
import { IconSource, KnownIcons, RoutesManager, type NavigableViewModel } from 'mvvm-lib-local';
import { t } from '../../i18n';
import { SettingsManager } from '../../managers/settings/SettingsManager';
import { AppRoutes } from '../app-routes';
import { AboutViewModel } from '../pages/about/AboutViewModel';
import { BibleViewModel } from '../pages/bible/BibleViewModel';
import { BooksViewModel } from '../pages/books/BooksViewModel';
import { CalendarViewModel } from '../pages/calendar/CalendarViewModel';
import { MeeinShaloshViewModel } from '../pages/meein-shalosh/MeeinShaloshViewModel';
import { PrayerDirectionViewModel } from '../pages/prayer-direction/PrayerDirectionViewModel';
import { PrayersViewModel } from '../pages/prayers/PrayersViewModel';
import { PsalmsSelectionViewModel } from '../pages/psalms/PsalmsSelectionViewModel';
import { SettingsViewModel } from '../pages/settings/SettingsViewModel';
import { SummaryViewModel } from '../pages/summary/SummaryViewModel';
import { TextReaderViewModel } from '../pages/text-reader/TextReaderViewModel';
import { ToolsViewModel } from '../pages/tools/ToolsViewModel';
import { UnitsViewModel } from '../pages/units/UnitsViewModel';

/**
 * The app's pages (`MainViewModel.cs` and `AppShell.xaml`): five tabs, and the pages they open, which have their own
 * header and a back button. Each visit resolves a new page view model, so a page always shows current times and settings.
 */
@injectable()
export class MainViewModel {
    readonly childViewModels: NavigableViewModel[] = [
        { title: t('SummaryViewTitle'), path: 'summary', icon: IconSource.fromKnownIcon(KnownIcons.Home), viewModelType: SummaryViewModel },
        {
            title: t('PrayersAndGracesTitle'),
            path: 'prayers',
            icon: IconSource.fromKnownIcon(KnownIcons.Prayers),
            viewModelType: PrayersViewModel,
        },
        { title: t('BooksTitle'), path: 'books', icon: IconSource.fromKnownIcon(KnownIcons.Books), viewModelType: BooksViewModel },
        { title: t('ToolsTitle'), path: 'tools', icon: IconSource.fromKnownIcon(KnownIcons.Tools), viewModelType: ToolsViewModel },
        { title: t('Settings'), path: 'settings', icon: IconSource.fromKnownIcon(KnownIcons.Settings), viewModelType: SettingsViewModel },
        {
            title: '',
            path: 'text/:textName/:textParam?/:startAt?',
            matchExactPath: true,
            hidden: true,
            viewModelType: TextReaderViewModel,
        },
        { title: t('TehillimTitle'), path: 'psalms', hidden: true, viewModelType: PsalmsSelectionViewModel },
        { title: t('BibleTitle'), path: 'bible', hidden: true, viewModelType: BibleViewModel },
        { title: t('MeeinShaloshTitle'), path: 'meein-shalosh', hidden: true, viewModelType: MeeinShaloshViewModel },
        { title: t('CalendarTitle'), path: 'calendar', hidden: true, viewModelType: CalendarViewModel },
        { title: t('PrayingDirectionTitle'), path: 'prayer-direction', hidden: true, viewModelType: PrayerDirectionViewModel },
        { title: t('UnitsTitle'), path: 'units', hidden: true, viewModelType: UnitsViewModel },
        { title: t('AboutCommandTitle'), path: 'about', hidden: true, viewModelType: AboutViewModel },
    ];

    /** The settings open first on the first run, as in the Xamarin app. */
    readonly defaultRoute: string;

    readonly applicationTitle = t('ApplicationTitle');
    readonly showAboutCommand: RelayCommand;

    constructor(
        @inject(SettingsManager) settingsManager: SettingsManager,
        @inject(RoutesManager) private readonly routesManager: RoutesManager,
    ) {
        this.defaultRoute = settingsManager.isFirstRun() ? 'settings' : 'summary';
        this.showAboutCommand = new RelayCommand(() => this.routesManager.goTo(AppRoutes.about));
    }

    /** The tab bar's entries. */
    get tabs(): readonly NavigableViewModel[] {
        return this.childViewModels.filter((child) => !child.hidden);
    }

    /**
     * Opens the tab `offset` places from `current` in the tab bar's order (a swipe). Past the first or the last tab,
     * and on a page that isn't a tab, it does nothing.
     */
    showAdjacentTab(current: NavigableViewModel | undefined, offset: 1 | -1): void {
        const index = current ? this.tabs.indexOf(current) : -1;
        const next = index >= 0 ? this.tabs[index + offset] : undefined;

        if (next) {
            this.routesManager.goTo(`/${next.link ?? next.path}`);
        }
    }
}
