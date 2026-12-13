import { defineRecipe, defineSlotRecipe } from '@chakra-ui/react';

/**
 * PrayPal's own recipes. Views get these through `createRecipeContext` / `createSlotRecipeContext`
 * components, so they don't carry their own colours, borders and font sizes.
 */

const focusRingInset = { outline: '2px solid', outlineColor: 'accent.focusRing', outlineOffset: '-2px' } as const;

/**
 * A tappable row. A tap draws the Android ripple (`data-ripple`, see `components/common/ripple.ts`) instead of the
 * browser's grey flash. Hover applies only where a pointer really hovers, so a tap on a phone doesn't leave the row
 * highlighted.
 */
export const tapFeedback = {
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    transition: 'background-color 0.2s ease-out',
    '@media (hover: hover)': { '&:hover': { bg: 'bg.muted' } },
} as const;

/** Text other than prayer text: secondary lines, notices, labels. */
export const appTextRecipe = defineRecipe({
    className: 'app-text',
    variants: {
        variant: {
            body: {},
            /** Under a title: a time, a detail, a reason. */
            secondary: { textStyle: 'sm', color: 'fg.muted' },
            muted: { color: 'fg.muted' },
            strong: { fontWeight: 'semibold' },
        },
    },
    defaultVariants: { variant: 'body' },
});

/** Prayer text, in the prayer font with room for the te'amim. */
export const prayerTextRecipe = defineRecipe({
    className: 'prayer-text',
    base: {
        fontFamily: 'prayer',
        // As light as the Xamarin app's text (Segoe UI Semilight).
        fontWeight: '350',
        lineHeight: '1.5',
        whiteSpace: 'pre-line',
    },
    variants: {
        size: {
            /** The reader sets the size (regular or large font) on the whole text. */
            inherit: { fontSize: '1em' },
            /** Prayer text outside the reader, by the large-font setting as in the reader (issue #13). */
            regular: { fontSize: '1.125rem' },
            large: { fontSize: '1.375rem' },
        },
        align: {
            start: {},
            justify: { textAlign: 'justify' },
        },
    },
    defaultVariants: { size: 'inherit', align: 'start' },
});

/** The accent bar at the top of every page, and the tab bar at the bottom on phones. */
export const appBarRecipe = defineSlotRecipe({
    className: 'app-bar',
    slots: ['root', 'toolbar', 'title'],
    base: {
        root: { bg: 'accent.solid', color: 'accent.contrast', flexShrink: '0' },
        toolbar: { display: 'flex', alignItems: 'center', gap: '1', minH: '3.5rem', px: '1' },
        title: {
            flex: '1',
            minW: '0',
            textStyle: 'lg',
            fontWeight: 'semibold',
            truncate: true,
            // A tab's bar has no back button before the title.
            _first: { ps: '3' },
        },
    },
    variants: {
        placement: {
            top: { root: { pt: 'env(safe-area-inset-top)' } },
            // The tab bar on phones; wider screens show the tabs under the top bar.
            bottom: { root: { pb: 'env(safe-area-inset-bottom)', display: { base: 'block', md: 'none' } } },
        },
    },
    defaultVariants: { placement: 'top' },
});

export const tabBarRecipe = defineSlotRecipe({
    className: 'tab-bar',
    slots: ['root', 'tab'],
    base: {
        root: { display: 'flex', justifyContent: 'space-around', maxW: 'page', mx: 'auto', w: 'full' },
        tab: {
            flex: '1',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.5',
            py: '2',
            textStyle: 'xs',
            opacity: 0.7,
            borderBottomWidth: { base: '0', md: '3px' },
            borderColor: 'transparent',
            '& svg': { fontSize: '1.375rem' },
            _hover: { opacity: 1 },
            _focusVisible: { ...focusRingInset, outlineColor: 'accent.contrast' },
            _selected: { opacity: 1, fontWeight: 'bold', borderColor: 'accent.contrast' },
        },
    },
    variants: {
        placement: {
            top: { root: { display: { base: 'none', md: 'flex' } } },
            bottom: {},
        },
    },
    defaultVariants: { placement: 'bottom' },
});

/** The rows of the tabs and of the calendar's day times (the Xamarin `ListView` item templates). */
export const itemsListRecipe = defineSlotRecipe({
    className: 'items-list',
    slots: ['root', 'item', 'row', 'body', 'title', 'subtitle', 'indicator'],
    base: {
        root: { display: 'flex', flexDirection: 'column', listStyleType: 'none' },
        item: { borderBottomWidth: '1px', borderColor: 'border.muted' },
        row: {
            display: 'flex',
            alignItems: 'center',
            gap: '3',
            w: 'full',
            px: '4',
            py: '3',
            textAlign: 'start',
            '&:is(button)': { ...tapFeedback, _focusVisible: focusRingInset },
        },
        body: { flex: '1', minW: '0' },
        title: { textStyle: 'lg' },
        subtitle: { textStyle: 'sm', color: 'fg.muted' },
        indicator: { display: 'flex', color: 'fg.subtle', flexShrink: '0' },
    },
    variants: {
        density: {
            /** Separated rows, for lists of things to open (the Prayers, Books and Tools tabs). */
            comfortable: {},
            /** Close rows without separators, read as one group under a title (the summary's times). */
            compact: {
                item: { borderBottomWidth: '0' },
                row: { py: '1.5', gap: '2' },
                // Room for a title and a subtitle, so rows without a time are as tall as the rest.
                body: { minH: '2.75rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' },
                title: { textStyle: 'md' },
            },
        },
    },
    defaultVariants: { density: 'comfortable' },
});

/** The summary tab: the times of now, today and this week, each group under its title (`SummaryPageView.xaml`). */
export const summaryRecipe = defineSlotRecipe({
    className: 'summary',
    slots: ['groups', 'group', 'groupTitle'],
    base: {
        groups: { display: 'flex', flexDirection: 'column', gap: '5', pt: '4', pb: '4' },
        group: {},
        // As in the Xamarin app: a small muted title over a line, with the group's rows close beneath it.
        groupTitle: {
            mx: '4',
            mb: '1',
            pb: '1',
            textStyle: 'sm',
            fontWeight: 'semibold',
            fontStyle: 'italic',
            color: 'accent.fg',
            borderBottomWidth: '1px',
            borderColor: 'accent.muted',
        },
    },
});

/** The unit converter: the amount and its unit, the opinion, and every unit's amount in a group under its title. */
export const unitsRecipe = defineSlotRecipe({
    className: 'units',
    slots: ['root', 'controls', 'group', 'groupTitle', 'row', 'unit', 'amount'],
    base: {
        root: { display: 'flex', flexDirection: 'column', gap: '5', pb: '4' },
        controls: { display: 'flex', flexDirection: 'column', gap: '4' },
        group: { display: 'flex', flexDirection: 'column', listStyleType: 'none' },
        groupTitle: {
            mb: '1',
            pb: '1',
            textStyle: 'sm',
            fontWeight: 'semibold',
            color: 'accent.fg',
            borderBottomWidth: '1px',
            borderColor: 'accent.muted',
        },
        row: {
            display: 'flex',
            alignItems: 'baseline',
            gap: '3',
            w: 'full',
            px: '2',
            py: '2',
            textAlign: 'start',
            borderRadius: 'l2',
            ...tapFeedback,
            _focusVisible: focusRingInset,
            // The unit converted from.
            _selected: { bg: 'accent.subtle', color: 'accent.fg', fontWeight: 'semibold' },
        },
        unit: { flex: '1', minW: '0', textStyle: 'md' },
        amount: { textStyle: 'md', fontVariantNumeric: 'tabular-nums', direction: 'ltr' },
    },
});

/** A prayer or book text. */
export const readerRecipe = defineSlotRecipe({
    className: 'reader',
    slots: ['root', 'section', 'heading', 'headingButton', 'items', 'item', 'title', 'subtitle', 'run'],
    base: {
        root: {
            maxW: 'page',
            mx: 'auto',
            px: '4',
            pb: 'calc(2rem + env(safe-area-inset-bottom))',
            // A prayer is read, not copied: a long press while scrolling shouldn't select the text or open its menu.
            userSelect: 'none',
            WebkitUserSelect: 'none',
            WebkitTouchCallout: 'none',
        },
        section: {},
        heading: {
            position: 'sticky',
            top: '0',
            zIndex: '1',
            bg: 'bg',
            color: 'accent.fg',
            fontSize: '1.25em',
            fontWeight: 'semibold',
            py: '2',
            mb: '1',
            borderBottomWidth: '1px',
            borderColor: 'accent.muted',
        },
        // Tapping a heading opens the jump list, as in the Xamarin app.
        headingButton: { w: 'full', textAlign: 'start', cursor: 'pointer' },
        items: { display: 'flex', flexDirection: 'column', gap: '1.5em', pt: '3', pb: '1.5em' },
        // Room for the section's sticky heading above a paragraph scrolled to.
        item: { scrollMarginTop: '3.5rem' },
        title: { color: 'accent.fg', fontSize: '0.85em', fontWeight: 'semibold', mb: '1' },
        subtitle: { color: 'fg.muted', fontSize: '0.85em', mb: '1' },
        run: {
            '&[data-highlighted]': { color: 'accent.fg' },
            '&[data-bold]': { fontWeight: 'bold' },
            // An instruction ("גברים אומרים:"), set apart as a printed siddur does: smaller, in the app's own font.
            '&[data-instruction]': { fontFamily: 'body', fontSize: '0.85em', fontWeight: 'normal', color: 'fg.muted' },
        },
    },
    variants: {
        size: {
            regular: { root: { fontSize: '1.125rem' } },
            // The large-font setting.
            large: { root: { fontSize: '1.375rem' } },
        },
    },
    defaultVariants: { size: 'regular' },
});

/** The picture of a text's heading in the Prayers tab's tip. */
export const headingPreviewRecipe = defineSlotRecipe({
    className: 'heading-preview',
    slots: ['root', 'title'],
    base: {
        root: { display: 'flex', alignItems: 'center', gap: '2', px: '3', py: '2', bg: 'bg', color: 'accent.fg', borderRadius: 'md' },
        title: { flex: '1', textStyle: 'lg', fontWeight: 'semibold' },
    },
});

export const calendarRecipe = defineSlotRecipe({
    className: 'calendar',
    slots: ['weekday', 'day', 'dayNumber', 'civilDate', 'details'],
    base: {
        weekday: { textAlign: 'center', textStyle: 'sm', color: 'fg.muted' },
        day: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minH: '3.25rem',
            borderRadius: 'md',
            borderWidth: '1px',
            borderColor: 'border.muted',
            cursor: 'pointer',
            fontWeight: 'medium',
            _hover: { bg: 'bg.muted' },
            '&[data-has-event]': { bg: 'accent.subtle', fontWeight: 'bold' },
            // The selected day.
            _pressed: { bg: 'accent.solid', borderColor: 'accent.solid', color: 'accent.contrast' },
        },
        dayNumber: { fontSize: 'lg', lineHeight: '1.2' },
        civilDate: { fontSize: 'xs', fontWeight: 'normal', lineHeight: '1.2', opacity: 0.75 },
        details: { borderTopWidth: '1px', borderColor: 'border.muted', pt: '3' },
    },
});

/** The arrow to the Temple Mount, on its page and in the prayer page's popup. */
export const compassRecipe = defineSlotRecipe({
    className: 'compass',
    slots: ['root', 'dial', 'arrow', 'placeholder', 'hint'],
    base: {
        // Sized by where it's shown (its page, or a panel in a prayer): the dial follows the container's width.
        root: { containerType: 'inline-size', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5' },
        dial: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            w: 'min(16rem, 80cqi)',
            aspectRatio: '1',
            borderRadius: 'full',
            borderWidth: '0.25rem',
            borderColor: 'accent.solid',
        },
        arrow: {
            display: 'flex',
            fontSize: 'min(7rem, 35cqi)',
            color: 'accent.fg',
            // The Lucide navigation arrow points up and to the right; -45° turns it to point straight up.
            transform: 'rotate(calc(var(--compass-angle, 0deg) - 45deg))',
            transition: 'transform 0.2s linear',
        },
        placeholder: { display: 'flex', fontSize: 'min(5rem, 26cqi)', color: 'fg.subtle' },
        hint: { color: 'fg.muted', textStyle: 'sm', textAlign: 'center' },
    },
});

export const tefillinMirrorRecipe = defineSlotRecipe({
    className: 'tefillin-mirror',
    slots: ['root', 'title', 'message', 'frame', 'video', 'loading'],
    base: {
        root: {
            display: 'flex',
            flexDirection: 'column',
            gap: '2',
            borderWidth: '1px',
            borderColor: 'accent.muted',
            borderRadius: 'md',
            p: '3',
            fontSize: 'md',
        },
        title: { fontWeight: 'semibold', color: 'accent.fg' },
        message: { textStyle: 'sm', color: 'fg.muted' },
        frame: { maxW: '20rem', w: 'full', mx: 'auto', borderRadius: 'md', overflow: 'hidden', bg: 'black' },
        // Mirrored, so it moves like a mirror does.
        video: { objectFit: 'cover', transform: 'scaleX(-1)' },
        loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'whiteAlpha.800' },
    },
});

/** A row of the settings' permissions table. */
export const permissionRowRecipe = defineSlotRecipe({
    className: 'permission-row',
    slots: ['root', 'icon', 'title', 'reason'],
    base: {
        root: { display: 'flex', gap: '3', alignItems: 'start' },
        icon: { display: 'flex', mt: '0.125rem', flexShrink: '0', color: 'fg.error', '&[data-allowed]': { color: 'fg.success' } },
        title: { fontWeight: 'semibold' },
        reason: { textStyle: 'sm', color: 'fg.muted' },
    },
});
