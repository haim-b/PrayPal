import { createSlotRecipeContext, type HTMLChakraProps, type SlotRecipeProps } from '@chakra-ui/react';
import type { ForwardRefExoticComponent, PropsWithoutRef, RefAttributes } from 'react';

const { withProvider, withContext } = createSlotRecipeContext({ key: 'appBar' });

export type AppBarProps = HTMLChakraProps<'header', SlotRecipeProps<'appBar'>>;

/** The accent bar (the theme's `appBar` recipe); `placement="bottom"` is the tab bar on phones. */
export const AppBar: ForwardRefExoticComponent<PropsWithoutRef<AppBarProps> & RefAttributes<HTMLElement>> = withProvider<
    HTMLElement,
    AppBarProps
>('header', 'root');

/** The bar's row of buttons and title. */
export const AppBarToolbar = withContext<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'toolbar');

export const AppBarTitle = withContext<HTMLHeadingElement, HTMLChakraProps<'h1'>>('h1', 'title');
