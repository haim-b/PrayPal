/** The app's icons: Chakra `Icon` components drawn with Lucide's SVGs, sized in em so they follow the text. */
import { Icon, type IconProps } from '@chakra-ui/react';
import type { ComponentType } from 'react';
import type { IconType } from 'react-icons';
import {
    LuArrowRight,
    LuBookOpen,
    LuCalendarDays,
    LuCamera,
    LuCheck,
    LuChevronLeft,
    LuChevronRight,
    LuCircleCheck,
    LuCompass,
    LuEllipsisVertical,
    LuHouse,
    LuInfo,
    LuLibrary,
    LuList,
    LuMail,
    LuMapPin,
    LuMessageSquare,
    LuMinus,
    LuNavigation,
    LuPause,
    LuPlay,
    LuPlus,
    LuRefreshCw,
    LuSettings,
    LuTriangleAlert,
    LuWrench,
    LuX,
} from 'react-icons/lu';

export type AppIcon = ComponentType<IconProps>;

function fromLucide(Svg: IconType, name: string): AppIcon {
    const AppIconComponent = (props: IconProps) => (
        <Icon fontSize="1.25em" {...props}>
            <Svg />
        </Icon>
    );
    AppIconComponent.displayName = name;
    return AppIconComponent;
}

/** Points right, which is back in the app's right-to-left layout. */
export const ArrowBackIcon = fromLucide(LuArrowRight, 'ArrowBackIcon');
export const BooksIcon = fromLucide(LuLibrary, 'BooksIcon');
export const CalendarIcon = fromLucide(LuCalendarDays, 'CalendarIcon');
export const CameraIcon = fromLucide(LuCamera, 'CameraIcon');
export const CheckIcon = fromLucide(LuCheck, 'CheckIcon');
export const ChevronLeftIcon = fromLucide(LuChevronLeft, 'ChevronLeftIcon');
export const ChevronRightIcon = fromLucide(LuChevronRight, 'ChevronRightIcon');
export const CloseIcon = fromLucide(LuX, 'CloseIcon');
export const CompassIcon = fromLucide(LuCompass, 'CompassIcon');
export const HomeIcon = fromLucide(LuHouse, 'HomeIcon');
export const InfoOutlineIcon = fromLucide(LuInfo, 'InfoOutlineIcon');
export const JumpListIcon = fromLucide(LuList, 'JumpListIcon');
export const LocationIcon = fromLucide(LuMapPin, 'LocationIcon');
export const MailIcon = fromLucide(LuMail, 'MailIcon');
export const MinusIcon = fromLucide(LuMinus, 'MinusIcon');
export const MoreIcon = fromLucide(LuEllipsisVertical, 'MoreIcon');
export const FeedbackIcon = fromLucide(LuMessageSquare, 'FeedbackIcon');
export const PauseIcon = fromLucide(LuPause, 'PauseIcon');
export const PlayIcon = fromLucide(LuPlay, 'PlayIcon');
export const PlusIcon = fromLucide(LuPlus, 'PlusIcon');
export const PrayersIcon =fromLucide(LuBookOpen, 'PrayersIcon');
export const RefreshIcon = fromLucide(LuRefreshCw, 'RefreshIcon');
export const SettingsIcon = fromLucide(LuSettings, 'SettingsIcon');
export const SuccessIcon = fromLucide(LuCircleCheck, 'SuccessIcon');
export const ToolsIcon = fromLucide(LuWrench, 'ToolsIcon');
export const WarningIcon = fromLucide(LuTriangleAlert, 'WarningIcon');
/** The arrow of the prayer direction compass. */
export const DirectionArrowIcon = fromLucide(LuNavigation, 'DirectionArrowIcon');
