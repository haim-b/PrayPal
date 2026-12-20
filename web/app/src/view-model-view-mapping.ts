import { COMMON_VIEW_MODEL_TO_VIEW_LIST, type ViewModelMapping } from 'mvvm-lib-local';
import { AboutView } from './components/pages/about/AboutView';
import { AboutViewModel } from './components/pages/about/AboutViewModel';
import { BibleView } from './components/pages/bible/BibleView';
import { BibleViewModel } from './components/pages/bible/BibleViewModel';
import { BooksView } from './components/pages/books/BooksView';
import { BooksViewModel } from './components/pages/books/BooksViewModel';
import { CalendarView } from './components/pages/calendar/CalendarView';
import { CalendarViewModel } from './components/pages/calendar/CalendarViewModel';
import { MeeinShaloshView } from './components/pages/meein-shalosh/MeeinShaloshView';
import { MeeinShaloshViewModel } from './components/pages/meein-shalosh/MeeinShaloshViewModel';
import { CompassView } from './components/pages/prayer-direction/CompassView';
import { CompassViewModel } from './components/pages/prayer-direction/CompassViewModel';
import { PrayerDirectionView } from './components/pages/prayer-direction/PrayerDirectionView';
import { PrayerDirectionViewModel } from './components/pages/prayer-direction/PrayerDirectionViewModel';
import { UnitsView } from './components/pages/units/UnitsView';
import { UnitsViewModel } from './components/pages/units/UnitsViewModel';
import { PrayersView } from './components/pages/prayers/PrayersView';
import { PrayersViewModel } from './components/pages/prayers/PrayersViewModel';
import { PsalmsSelectionView } from './components/pages/psalms/PsalmsSelectionView';
import { PsalmsSelectionViewModel } from './components/pages/psalms/PsalmsSelectionViewModel';
import { SettingsView } from './components/pages/settings/SettingsView';
import { SettingsViewModel } from './components/pages/settings/SettingsViewModel';
import { SummaryView } from './components/pages/summary/SummaryView';
import { SummaryViewModel } from './components/pages/summary/SummaryViewModel';
import { TefillinMirrorView } from './components/pages/text-reader/TefillinMirrorView';
import { TefillinMirrorViewModel } from './components/pages/text-reader/TefillinMirrorViewModel';
import { TextReaderView } from './components/pages/text-reader/TextReaderView';
import { TextReaderViewModel } from './components/pages/text-reader/TextReaderViewModel';
import { ToolsView } from './components/pages/tools/ToolsView';
import { ToolsViewModel } from './components/pages/tools/ToolsViewModel';

/** Each view model's View, registered on the `DataTemplatesRegistry` at startup. */
export const VIEW_MODEL_VIEW_MAP: readonly ViewModelMapping[] = [
    ...COMMON_VIEW_MODEL_TO_VIEW_LIST,
    { viewModel: SummaryViewModel, component: SummaryView },
    { viewModel: PrayersViewModel, component: PrayersView },
    { viewModel: BooksViewModel, component: BooksView },
    { viewModel: ToolsViewModel, component: ToolsView },
    { viewModel: SettingsViewModel, component: SettingsView },
    { viewModel: TextReaderViewModel, component: TextReaderView },
    { viewModel: TefillinMirrorViewModel, component: TefillinMirrorView },
    { viewModel: PsalmsSelectionViewModel, component: PsalmsSelectionView },
    { viewModel: BibleViewModel, component: BibleView },
    { viewModel: MeeinShaloshViewModel, component: MeeinShaloshView },
    { viewModel: CalendarViewModel, component: CalendarView },
    { viewModel: PrayerDirectionViewModel, component: PrayerDirectionView },
    { viewModel: UnitsViewModel, component: UnitsView },
    // Shown on its page, and in its panel at the top of a prayer.
    { viewModel: CompassViewModel, component: CompassView },
    { viewModel: AboutViewModel, component: AboutView },
];
