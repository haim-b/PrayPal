import { IconSource, KnownIcons, type IconSourceType, type KnownIconSource } from 'mvvm-lib-local';
import {
    ArrowBackIcon,
    BooksIcon,
    CalendarIcon,
    CameraIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    CloseIcon,
    CompassIcon,
    HomeIcon,
    InfoOutlineIcon,
    JumpListIcon,
    LocationIcon,
    MailIcon,
    MoreIcon,
    PrayersIcon,
    SettingsIcon,
    SuccessIcon,
    ToolsIcon,
    WarningIcon,
    type AppIcon,
} from './icons';

/** Exhaustive, so a `KnownIcons` member without an icon doesn't compile. */
const KNOWN_ICONS: Record<KnownIcons, AppIcon> = {
    [KnownIcons.ArrowBack]: ArrowBackIcon,
    [KnownIcons.Books]: BooksIcon,
    [KnownIcons.Calendar]: CalendarIcon,
    [KnownIcons.Camera]: CameraIcon,
    [KnownIcons.ChevronLeft]: ChevronLeftIcon,
    [KnownIcons.ChevronRight]: ChevronRightIcon,
    [KnownIcons.Close]: CloseIcon,
    [KnownIcons.Compass]: CompassIcon,
    [KnownIcons.Home]: HomeIcon,
    [KnownIcons.InfoOutline]: InfoOutlineIcon,
    [KnownIcons.JumpList]: JumpListIcon,
    [KnownIcons.Location]: LocationIcon,
    [KnownIcons.Mail]: MailIcon,
    [KnownIcons.More]: MoreIcon,
    [KnownIcons.Prayers]: PrayersIcon,
    [KnownIcons.Settings]: SettingsIcon,
    [KnownIcons.Success]: SuccessIcon,
    [KnownIcons.Tools]: ToolsIcon,
    [KnownIcons.Warning]: WarningIcon,
};

/** The icon component for a view model's `IconSource`. PrayPal names only known icons. */
export function getIconFromSource(source: IconSource<IconSourceType>): AppIcon {
    return KNOWN_ICONS[(source as IconSource<KnownIconSource>).source] ?? WarningIcon;
}
