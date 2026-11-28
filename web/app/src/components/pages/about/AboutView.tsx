import { Heading, Stack } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { AppText } from '../../common/AppText';
import { PageContent, PageLayout } from '../../common/PageLayout';
import type { AboutViewModel } from './AboutViewModel';

export const AboutView = observer(({ viewModel: vm }: PropsWithViewModel<AboutViewModel>) => (
    <PageLayout viewModel={vm}>
        <PageContent>
            <Stack gap="4">
                <Heading as="h2" size="2xl" tone="accent">
                    {vm.heading}
                </Heading>
                {vm.paragraphs.map((paragraph, index) => (
                    <AppText key={index} whiteSpace="pre-line">
                        {paragraph}
                    </AppText>
                ))}
                {vm.version && (
                    <AppText variant="secondary" dir="ltr" textAlign="end">
                        {vm.version}
                    </AppText>
                )}
            </Stack>
        </PageContent>
    </PageLayout>
));
