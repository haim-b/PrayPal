import {
    Box,
    createSlotRecipeContext,
    Flex,
    IconButton,
    Menu,
    Portal,
    useLocaleContext,
    type HTMLChakraProps,
    type SlotRecipeProps,
} from '@chakra-ui/react';
import { useContainer } from 'inversify-react';
import { observer } from 'mobx-react-lite';
import { bindCommand } from 'mvvm-mobx';
import { useRouteNavigation, ViewModelRoutes, type NavigableViewModel } from 'mvvm-lib-local';
import { useMemo } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { t } from '../../i18n';
import { AppBar, AppBarTitle, AppBarToolbar } from '../common/AppBar';
import { NO_LOADING_PROP_BINDING } from '../common/command-binding';
import { useSwipe } from '../common/useSwipe';
import { getIconFromSource } from '../getIconFromSource';
import { MoreIcon } from '../icons';
import { MainViewModel } from './MainViewModel';

const tabBar = createSlotRecipeContext({ key: 'tabBar' });
const TabBarRoot = tabBar.withProvider<HTMLDivElement, HTMLChakraProps<'div', SlotRecipeProps<'tabBar'>>>('div', 'root');
const TabLink = tabBar.withContext<HTMLAnchorElement, LinkProps>(Link, 'tab');

/**
 * What the Xamarin Shell drew: on the tabs, the app bar (with the About menu) and the tab bar; a page opened from a
 * tab has its own header instead. The only bridge from the router to the view models: it resolves `MainViewModel`.
 */
export const MainLayout = observer(() => {
    const container = useContainer();
    const vm = useMemo(() => container.get(MainViewModel), [container]);
    const navigation = useRouteNavigation<NavigableViewModel>(vm.childViewModels);
    const matched = navigation.matched?.route;
    const isTabPage = !matched?.hidden;
    const { dir } = useLocaleContext();
    // On a tab, swiping sideways opens the neighbouring tab, as on the Xamarin Shell's tabs.
    const swipeHandlers = useSwipe((direction) => vm.showAdjacentTab(matched, direction === 'next' ? 1 : -1), dir);

    return (
        <Flex direction="column" h="100%">
            {isTabPage && (
                <AppBar>
                    <AppBarToolbar>
                        <AppBarTitle>{vm.applicationTitle}</AppBarTitle>
                        <Menu.Root positioning={{ placement: 'bottom-end' }}>
                            <Menu.Trigger asChild>
                                <IconButton variant="appBar" aria-label={t('More')}>
                                    <MoreIcon />
                                </IconButton>
                            </Menu.Trigger>
                            <Portal>
                                <Menu.Positioner>
                                    <Menu.Content>
                                        <Menu.Item value="about" {...bindCommand(vm.showAboutCommand, undefined, NO_LOADING_PROP_BINDING)}>
                                            {t('AboutCommandTitle')}
                                        </Menu.Item>
                                    </Menu.Content>
                                </Menu.Positioner>
                            </Portal>
                        </Menu.Root>
                    </AppBarToolbar>
                    {/* On wide screens the tabs sit under the app bar. */}
                    <TabBar tabs={vm.tabs} selected={matched} placement="top" />
                </AppBar>
            )}

            <Box as="main" flex="1" minH="0" {...(isTabPage ? swipeHandlers : {})}>
                <ViewModelRoutes routes={vm.childViewModels} defaultRoute={vm.defaultRoute} navigation={navigation} />
            </Box>

            {isTabPage && (
                <AppBar as="nav" placement="bottom">
                    <TabBar tabs={vm.tabs} selected={matched} placement="bottom" />
                </AppBar>
            )}
        </Flex>
    );
});

interface TabBarProps {
    tabs: readonly NavigableViewModel[];
    selected: NavigableViewModel | undefined;
    placement: 'top' | 'bottom';
}

const TabBar = ({ tabs, selected, placement }: TabBarProps) => (
    <TabBarRoot role="tablist" placement={placement}>
        {tabs.map((tab) => {
            const Icon = tab.icon ? getIconFromSource(tab.icon) : undefined;

            return (
                <TabLink key={tab.path} to={`/${tab.link ?? tab.path}`} role="tab" aria-selected={tab === selected}>
                    {Icon && <Icon />}
                    {String(tab.title)}
                </TabLink>
            );
        })}
    </TabBarRoot>
);
