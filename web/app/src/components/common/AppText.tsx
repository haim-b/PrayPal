import { createRecipeContext, type HTMLChakraProps, type RecipeProps } from '@chakra-ui/react';
import type { ForwardRefExoticComponent, PropsWithoutRef, RefAttributes } from 'react';

type TextComponent<P> = ForwardRefExoticComponent<PropsWithoutRef<P> & RefAttributes<HTMLParagraphElement>>;

const appText = createRecipeContext({ key: 'appText' });

export type AppTextProps = HTMLChakraProps<'p', RecipeProps<'appText'>>;

/** Text other than prayer text, styled by the theme's `appText` recipe (`variant="secondary"` and so on). */
export const AppText: TextComponent<AppTextProps> = appText.withContext<HTMLParagraphElement, AppTextProps>('p');

const prayerText = createRecipeContext({ key: 'prayerText' });

export type PrayerTextProps = HTMLChakraProps<'p', RecipeProps<'prayerText'>>;

/** Prayer text, in the prayer font (the theme's `prayerText` recipe). */
export const PrayerText: TextComponent<PrayerTextProps> = prayerText.withContext<HTMLParagraphElement, PrayerTextProps>('p');
