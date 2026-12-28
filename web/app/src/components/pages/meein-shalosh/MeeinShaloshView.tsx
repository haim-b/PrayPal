import { Checkbox, Flex, Grid, Spinner, Stack } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { t } from '../../../i18n';
import { toCssTextSize } from '../../../managers/settings/text-size';
import { AppText, PrayerText } from '../../common/AppText';
import { PageContent, PageLayout } from '../../common/PageLayout';
import type { MeeinShaloshChoice, MeeinShaloshViewModel } from './MeeinShaloshViewModel';

export const MeeinShaloshView = observer(({ viewModel: vm }: PropsWithViewModel<MeeinShaloshViewModel>) => {
    const { choices } = vm;

    return (
        <PageLayout viewModel={vm}>
            <PageContent>
                <Stack gap="5">
                    <Grid templateColumns="auto 1fr" columnGap="6" rowGap="3" alignItems="center">
                        <Choice vm={vm} choice="mezonot" label={t('MeeinShaloshDaganTitle')} />
                        <Choice vm={vm} choice="mezonotIsrael" label={t('OfIsraelTitle')} hidden={!vm.showMezonotOfIsrael} />
                        <Choice vm={vm} choice="geffen" label={t('MeeinShaloshWineTitle')} />
                        <Choice vm={vm} choice="geffenIsrael" label={t('OfIsraelTitle')} hidden={!choices.geffen} />
                        <Choice vm={vm} choice="fruit" label={t('MeeinShalosh7KindsTitle')} />
                        <Choice vm={vm} choice="fruitIsrael" label={t('OfIsraelTitle')} hidden={!choices.fruit} />
                    </Grid>

                    {!vm.isReady ? (
                        <Flex justify="center" py="6">
                            <Spinner />
                        </Flex>
                    ) : vm.text ? (
                        <PrayerText style={{ fontSize: toCssTextSize(vm.textSize) }}>
                            {vm.text}
                        </PrayerText>
                    ) : (
                        <AppText variant="muted">{t('MeeinShaloshNothingSelected')}</AppText>
                    )}
                </Stack>
            </PageContent>
        </PageLayout>
    );
});

interface ChoiceProps {
    vm: MeeinShaloshViewModel;
    choice: MeeinShaloshChoice;
    label: string;
    /** Keeps its grid cell, so the rows stay aligned. */
    hidden?: boolean;
}

const Choice = observer(({ vm, choice, label, hidden }: ChoiceProps) => (
    <Checkbox.Root
        checked={vm.choices[choice]}
        onCheckedChange={(e) => vm.setChoice(choice, e.checked === true)}
        visibility={hidden ? 'hidden' : undefined}
        colorPalette="accent"
    >
        <Checkbox.HiddenInput />
        <Checkbox.Control />
        <Checkbox.Label>{label}</Checkbox.Label>
    </Checkbox.Root>
));
