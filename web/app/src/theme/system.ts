import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';
import { alertAnatomy, collapsibleAnatomy, switchAnatomy, toastAnatomy } from '@chakra-ui/react/anatomy';
import {
    appBarRecipe,
    appTextRecipe,
    calendarRecipe,
    compassRecipe,
    headingPreviewRecipe,
    itemsListRecipe,
    permissionRowRecipe,
    prayerTextRecipe,
    readerRecipe,
    summaryRecipe,
    unitsRecipe,
    tabBarRecipe,
    tapFeedback,
    tefillinMirrorRecipe,
} from './recipes';

/** The panel's top and bottom padding, kept inside the height the collapsible animates. */
const panelSpacer = { content: '""', display: 'block', h: '2' } as const;

/**
 * PrayPal's Chakra system. Besides the app's look, it defines the recipe variants that the
 * vendored mvvm-lib-local components use: Button `variant="secondary"` and Toast `size` / `source`.
 * Views take their styling from here (and `recipes.ts`), keeping only layout props.
 *
 * After changing variants, regenerate the typings: `npm run theme:types` (runs on postinstall too).
 */
const config = defineConfig({
    globalCss: {
        'html, body': {
            bg: 'bg',
            color: 'fg',
            height: '100%',
            overscrollBehavior: 'none',
        },
        '#root': {
            height: '100%',
        },
        // The touch ripple (components/common/ripple.ts): clipped to its element, drawn in the element's text colour.
        '[data-ripple]': {
            position: 'relative',
            overflow: 'hidden',
        },
        '.ripple': {
            position: 'absolute',
            borderRadius: 'full',
            pointerEvents: 'none',
            background: 'color-mix(in srgb, currentColor 16%, transparent)',
            transform: 'scale(0)',
        },
        // mvvm-lib-local's page slide reads this to mirror itself in right-to-left.
        'html[dir=rtl]': {
            '--transform-factor': '-1',
        },
    },
    theme: {
        tokens: {
            colors: {
                accent: {
                    50: { value: '#E3F2FD' },
                    100: { value: '#BBDEFB' },
                    200: { value: '#90CAF9' },
                    300: { value: '#64B5F6' },
                    400: { value: '#42A5F5' },
                    500: { value: '#2196F3' },
                    600: { value: '#1E88E5' },
                    700: { value: '#1976D2' },
                    800: { value: '#1565C0' },
                    900: { value: '#0D47A1' },
                    950: { value: '#082C66' },
                },
            },
            fonts: {
                heading: { value: "'Assistant', system-ui, sans-serif" },
                body: { value: "'Assistant', system-ui, sans-serif" },
                // Segoe UI where the system has it (it can't be bundled), and the bundled Noto Sans Hebrew, which looks
                // much the same, everywhere else. Both render te'amim; many Hebrew fonts break words that carry them.
                prayer: { value: "'Segoe UI', 'Noto Sans Hebrew Variable', 'Noto Sans Hebrew', sans-serif" },
            },
            sizes: {
                /** The width of a page's content on wide screens. */
                page: { value: '48rem' },
            },
        },
        semanticTokens: {
            colors: {
                accent: {
                    solid: { value: { _light: '{colors.accent.500}', _dark: '{colors.accent.400}' } },
                    contrast: { value: 'white' },
                    fg: { value: { _light: '{colors.accent.700}', _dark: '{colors.accent.300}' } },
                    muted: { value: { _light: '{colors.accent.100}', _dark: '{colors.accent.900}' } },
                    subtle: { value: { _light: '{colors.accent.50}', _dark: '{colors.accent.950}' } },
                    emphasized: { value: { _light: '{colors.accent.200}', _dark: '{colors.accent.800}' } },
                    focusRing: { value: '{colors.accent.500}' },
                },
                // Names used by mvvm-lib-local components.
                primary: { value: '{colors.accent.fg}' },
                textLightGray: { value: '{colors.fg.muted}' },
            },
        },
        recipes: {
            button: {
                variants: {
                    variant: {
                        // The default response of mvvm-lib-local's dialogs.
                        primary: {
                            bg: 'accent.solid',
                            color: 'accent.contrast',
                            _hover: { bg: 'accent.emphasized' },
                            _expanded: { bg: 'accent.emphasized' },
                        },
                        secondary: {
                            bg: 'transparent',
                            borderWidth: '1px',
                            borderColor: 'accent.solid',
                            color: 'accent.fg',
                            _hover: { bg: 'accent.subtle' },
                            _expanded: { bg: 'accent.subtle' },
                        },
                        /** An icon button on the accent app bar. */
                        appBar: {
                            bg: 'transparent',
                            color: 'inherit',
                            _hover: { bg: 'whiteAlpha.200' },
                            _expanded: { bg: 'whiteAlpha.200' },
                        },
                        /** A text button on the accent app bar. */
                        appBarOutline: {
                            bg: 'transparent',
                            color: 'inherit',
                            borderWidth: '1px',
                            borderColor: 'whiteAlpha.700',
                            _hover: { bg: 'whiteAlpha.200' },
                        },
                        /** A row of a list of choices, such as the jump list. */
                        listItem: {
                            bg: 'transparent',
                            color: 'fg',
                            justifyContent: 'start',
                            textAlign: 'start',
                            whiteSpace: 'normal',
                            h: 'auto',
                            py: '2.5',
                            ...tapFeedback,
                        },
                    },
                },
            },
            heading: {
                variants: {
                    tone: {
                        plain: {},
                        accent: { color: 'accent.fg' },
                        muted: { color: 'fg.muted' },
                    },
                },
                defaultVariants: { tone: 'plain' },
            },
            spinner: {
                base: { color: 'accent.solid' },
            },
            appText: appTextRecipe,
            prayerText: prayerTextRecipe,
        },
        slotRecipes: {
            appBar: appBarRecipe,
            tabBar: tabBarRecipe,
            itemsList: itemsListRecipe,
            reader: readerRecipe,
            summary: summaryRecipe,
            units: unitsRecipe,
            headingPreview: headingPreviewRecipe,
            calendar: calendarRecipe,
            compass: compassRecipe,
            tefillinMirror: tefillinMirrorRecipe,
            permissionRow: permissionRowRecipe,
            collapsible: {
                slots: collapsibleAnatomy.keys(),
                variants: {
                    variant: {
                        plain: {},
                        /** A bordered panel whose accent title opens it (the reader's collapsible paragraphs, the Psalms prayers). */
                        panel: {
                            root: { borderWidth: '1px', borderColor: 'accent.solid', borderRadius: 'md', overflow: 'hidden' },
                            trigger: {
                                display: 'block',
                                w: 'full',
                                px: '3',
                                py: '1.5',
                                bg: 'accent.solid',
                                color: 'accent.contrast',
                                fontSize: '0.9em',
                                fontWeight: 'semibold',
                                textAlign: 'center',
                                cursor: 'pointer',
                                _focusVisible: { outline: '2px solid', outlineColor: 'accent.focusRing', outlineOffset: '-2px' },
                                _open: { bg: 'transparent', color: 'accent.fg' },
                            },
                            content: { px: '3', _before: panelSpacer, _after: panelSpacer },
                        },
                        /** A tip on the accent bar at the bottom of a tab. */
                        banner: {
                            root: { bg: 'accent.solid', color: 'accent.contrast', flexShrink: '0' },
                            trigger: {
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '2',
                                w: 'full',
                                px: '4',
                                py: '2',
                                textAlign: 'start',
                                cursor: 'pointer',
                                _focusVisible: { outline: '2px solid', outlineColor: 'accent.contrast', outlineOffset: '-2px' },
                            },
                            indicator: { flexShrink: '0', transition: 'transform 0.2s', _open: { transform: 'rotate(180deg)' } },
                            content: { px: '4', _after: { content: '""', display: 'block', h: '3' } },
                        },
                    },
                },
                defaultVariants: { variant: 'plain' },
            },
            alert: {
                slots: alertAnatomy.keys(),
                base: {
                    description: { whiteSpace: 'pre-line' },
                },
            },
            switch: {
                slots: switchAnatomy.keys(),
                variants: {
                    size: {
                        md: { label: { textStyle: 'md' } },
                    },
                },
            },
            toast: {
                slots: toastAnatomy.keys(),
                base: {
                    root: {
                        padding: 0,
                        overflow: 'hidden',
                        cursor: 'pointer',
                        bg: 'bg.panel',
                        color: 'fg',
                        borderWidth: '1px',
                        borderColor: 'border',
                    },
                    // The start-side strip with the level's icon (`ToastInteractionHandler`).
                    indicator: {
                        alignSelf: 'stretch',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingInline: '0.5rem',
                        color: 'white',
                        bg: 'orange.500',
                        '&[data-level=info]': { bg: 'accent.solid' },
                        '&[data-level=success]': { bg: 'green.600' },
                        '&[data-level=error]': { bg: 'red.600' },
                    },
                },
                variants: {
                    size: {
                        regular: {
                            root: { textStyle: 'sm' },
                        },
                        compact: {
                            root: { textStyle: 'xs', minWidth: 'auto' },
                            title: { textStyle: 'xs' },
                            description: { textStyle: 'xs' },
                        },
                    },
                    source: {
                        live: {},
                        replay: {
                            root: { opacity: 0.9 },
                        },
                    },
                },
                defaultVariants: {
                    size: 'regular',
                    source: 'live',
                },
            },
        },
    },
});

export const system = createSystem(defaultConfig, config);
