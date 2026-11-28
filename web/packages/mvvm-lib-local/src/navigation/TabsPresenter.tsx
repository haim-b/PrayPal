import { Box, Flex, Tabs, useLocaleContext } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ViewModelPresenter } from '../ViewModelPresenter';
import { NavigableViewModel } from './NavigableViewModel';
import { useRouteNavigation } from './useRouteNavigation';
import { ViewModelRoutes } from './ViewModelRoutes';

interface TabsPresenterProps {
  tabs: NavigableViewModel[];
  /** Relative to the parent route; shown when the URL matches no tab. */
  defaultRoute: string;
  /** Shown before the tabs, in the same bar. */
  header?: ReactNode;
  renderTab?: (viewModel: unknown) => ReactNode;
}

/**
 * Tabs bound to the URL: each tab is a segment under the route this is rendered in, so tabs can be
 * linked to, and a tab's view can nest its own `TabsPresenter` one segment deeper.
 * Must be rendered in a splat route (`path/*`).
 */
export const TabsPresenter = observer(({ tabs, defaultRoute, header, renderTab }: TabsPresenterProps) => {
  // Re-renders on a locale change, so that titles given as translating getters are read again.
  useLocaleContext();
  const navigation = useRouteNavigation(tabs);

  return (
    <Tabs.Root
      value={navigation.matched?.route.path ?? null}
      // The triggers' Links navigate. Left on, the tabs would also click the selected trigger's link whenever
      // the value changes, re-navigating to the previous tab before the router commits the new location.
      navigate={null}
      activationMode="manual"
      variant="plain"
      h="full"
      display="flex"
      flexDirection="column"
    >
      <Flex
        align="center"
        gap="1.875rem" // 30px
        ps="1.875rem" // 30px
        pe="1.25rem"
        h="3.125rem" // 50px
        flexShrink={0}
        position="relative"
        zIndex={1}
        color="white"
        bg="#051434e5"
        backdropFilter="blur(18px)"
        boxShadow="0px 3px 8px 0px #00050d33"
      >
        {header}
        <Tabs.List gap="0.75rem" border="none">
          {tabs
            .filter((tab) => !tab.hidden)
            .map((tab) => (
              <Tabs.Trigger
                key={tab.path}
                value={tab.path}
                asChild
                h="3.125rem" // 50px
                px="1.5rem"
                fontSize="1.125rem" // 18px
                fontWeight={400}
                color="white"
                _selected={{ color: '#00ddff' }}
                data-testid={`tab_${tab.path}`}
              >
                <Link to={tab.link ?? tab.path}>
                  <ViewModelPresenter viewModel={tab.title} as="span" />
                </Link>
              </Tabs.Trigger>
            ))}
          <Tabs.Indicator
            bg="transparent"
            shadow="none"
            rounded="none"
            zIndex={1}
            pointerEvents="none"
            _after={{
              content: '""',
              position: 'absolute',
              insetInline: 0,
              bottom: 0,
              h: '2px',
              bgImage:
                'linear-gradient(var(--gradient-dir-forwards, 90deg), rgba(65, 208, 255, 0) 0%, #41d0ff 48.72%, rgba(65, 208, 255, 0) 100%)',
            }}
          />
        </Tabs.List>
      </Flex>

      <Box flex={1} minH={0}>
        <ViewModelRoutes routes={tabs} defaultRoute={defaultRoute} navigation={navigation} renderRoute={renderTab} />
      </Box>
    </Tabs.Root>
  );
});
