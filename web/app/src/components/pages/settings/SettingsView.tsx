import {
    Box,
    Button,
    chakra,
    createSlotRecipeContext,
    Field,
    Flex,
    Heading,
    NativeSelect,
    Stack,
    Switch,
    type HTMLChakraProps,
} from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';
import type { PropsWithViewModel } from 'mvvm-lib';
import { bindCommand } from 'mvvm-mobx';
import { t } from '../../../i18n';
import { AppText } from '../../common/AppText';
import { PageContent, ScrollArea } from '../../common/PageLayout';
import { CheckIcon, FeedbackIcon, SuccessIcon, WarningIcon } from '../../icons';
import type { AccentName } from '../../../theme/accent-palettes';
import type { SettingOption, SettingsViewModel } from './SettingsViewModel';

const permissionRow = createSlotRecipeContext({ key: 'permissionRow' });
const PermissionRow = permissionRow.withProvider<HTMLLIElement, HTMLChakraProps<'li'>>('li', 'root');
const PermissionIcon = permissionRow.withContext<HTMLSpanElement, HTMLChakraProps<'span'> & { 'data-allowed'?: '' }>('span', 'icon');
const PermissionTitle = permissionRow.withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'title');
const PermissionReason = permissionRow.withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'reason');

export const SettingsView = observer(({ viewModel: vm }: PropsWithViewModel<SettingsViewModel>) => (
    <ScrollArea>
        <PageContent>
            <Stack gap="8">
                <SettingsGroup title={t('PrayerSettingsTitle')}>
                    <SelectSetting label={t('NusachSettingLabel')} value={vm.nusach} options={vm.nusachOptions} onChange={vm.setNusach} />
                    <SelectSetting label={t('GenderSettingLabel')} value={vm.gender} options={vm.genderOptions} onChange={vm.setGender} />
                    <SelectSetting
                        label={t('PurimDaysSettingLabel')}
                        value={vm.purimDays}
                        options={vm.purimDaysOptions}
                        onChange={vm.setPurimDays}
                    />
                    {vm.showVeanenuSetting && (
                        <SwitchSetting label={t('ShowVeanenu')} checked={vm.showVeanenu} onChange={vm.setShowVeanenu} />
                    )}
                </SettingsGroup>

                <SettingsGroup title={t('TimeSettingsTitle')}>
                    <SelectSetting
                        label={t('TimeCalcMethodLabel')}
                        value={vm.timeCalcMethod}
                        options={vm.timeCalcMethodOptions}
                        onChange={vm.setTimeCalcMethod}
                    />
                    <SelectSetting
                        label={t('AlotSettingLabel')}
                        value={vm.alot}
                        options={vm.alotOptions}
                        onChange={vm.setAlot}
                    />
                    <SelectSetting
                        label={t('NightfallSettingLabel')}
                        value={vm.nightfall}
                        options={vm.nightfallOptions}
                        onChange={vm.setNightfall}
                    />
                    <SelectSetting
                        label={t('CandleLightingSettingLabel')}
                        value={vm.candleLightingMinutes}
                        options={vm.candleLightingOptions}
                        onChange={vm.setCandleLightingMinutes}
                    />
                    <SelectSetting
                        label={t('ShabbatEndSettingLabel')}
                        value={vm.shabbatEnd}
                        options={vm.shabbatEndOptions}
                        onChange={vm.setShabbatEnd}
                    />
                    <SwitchSetting
                        label={t('UseChulSettingTitle')}
                        details={t('UseChulSettingDescription')}
                        checked={vm.isInChul}
                        onChange={vm.setIsInChul}
                    />
                </SettingsGroup>

                <SettingsGroup title={t('DisplaySettingsTitle')}>
                    <SelectSetting
                        label={t('FontSizeSettingLabel')}
                        value={vm.textSizeMode}
                        options={vm.fontSizeOptions}
                        onChange={vm.setTextSizeMode}
                    />
                    <SelectSetting label={t('ThemeSettingLabel')} value={vm.theme} options={vm.themeOptions} onChange={vm.setTheme} />
                    <AccentSetting value={vm.accent} options={vm.accentOptions} onChange={vm.setAccent} />
                </SettingsGroup>

                <SettingsGroup title={t('PermissionsTitle')}>
                    <AppText whiteSpace="pre-line">{t('PermissionsTableInstruction')}</AppText>
                    {vm.arePermissionsRequired && (
                        <Button alignSelf="start" variant="primary" {...bindCommand(vm.requestPermissionsCommand)}>
                            {t('RequestAllPermissionsCommandTitle')}
                        </Button>
                    )}
                    <Stack gap="3" as="ul" listStyleType="none">
                        {vm.permissions.map((permission) => (
                            <PermissionRow key={permission.kind}>
                                <PermissionIcon data-allowed={permission.isAllowed ? '' : undefined}>
                                    {permission.isAllowed ? <SuccessIcon aria-label="✓" /> : <WarningIcon aria-label="✗" />}
                                </PermissionIcon>
                                <Box>
                                    <PermissionTitle>{permission.title}</PermissionTitle>
                                    <PermissionReason>{permission.reason}</PermissionReason>
                                </Box>
                            </PermissionRow>
                        ))}
                    </Stack>
                </SettingsGroup>

                <SettingsGroup title={t('ContactUsLabel')}>
                    <AppText variant="secondary">{t('ReportIssueDescription')}</AppText>
                    <Button alignSelf="start" variant="secondary" {...bindCommand(vm.reportIssueCommand)}>
                        <FeedbackIcon />
                        {t('ReportIssueButton')}
                    </Button>
                </SettingsGroup>
            </Stack>
        </PageContent>
    </ScrollArea>
));

/** Settings on one subject, under its title. */
const SettingsGroup = ({ title, children }: { title: string; children: ReactNode }) => (
    <Stack as="section" gap="5">
        <Heading as="h2" size="md" tone="accent" pb="1" borderBottomWidth="1px">
            {title}
        </Heading>
        {children}
    </Stack>
);

interface SelectSettingProps<T> {
    label: string;
    value: T;
    options: readonly SettingOption<T>[];
    onChange: (value: T) => void;
}

/** A setting with a list of values. The options are chosen by position, so any value type works. */
function SelectSetting<T>({ label, value, options, onChange }: SelectSettingProps<T>) {
    return (
        <Field.Root>
            <Field.Label>{label}</Field.Label>
            <NativeSelect.Root>
                <NativeSelect.Field
                    value={String(options.findIndex((option) => option.value === value))}
                    onChange={(e) => onChange(options[Number(e.currentTarget.value)].value)}
                >
                    {options.map((option, index) => (
                        <option key={index} value={index}>
                            {option.title}
                        </option>
                    ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
            </NativeSelect.Root>
        </Field.Root>
    );
}

interface AccentSettingProps {
    value: string;
    options: SettingsViewModel['accentOptions'];
    onChange: (value: AccentName) => void;
}

/** The accent colors as swatches (issue #10); the chosen one has a check. */
const AccentSetting = ({ value, options, onChange }: AccentSettingProps) => (
    <Field.Root>
        <Field.Label id="accent-label">{t('AccentSettingLabel')}</Field.Label>
        <Flex role="radiogroup" aria-labelledby="accent-label" wrap="wrap" gap="3">
            {options.map((option) => (
                <AccentSwatch
                    key={option.value}
                    role="radio"
                    aria-checked={option.value === value}
                    aria-label={option.title}
                    title={option.title}
                    style={{ backgroundColor: option.color, color: option.contrast }}
                    onClick={() => onChange(option.value)}
                >
                    {option.value === value && <CheckIcon />}
                </AccentSwatch>
            ))}
        </Flex>
    </Field.Root>
);

const AccentSwatch = chakra('button', {
    base: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSize: '2.5rem',
        borderRadius: 'full',
        fontSize: '1.25rem',
        cursor: 'pointer',
        '&[aria-checked=true]': { outline: '2px solid', outlineColor: 'fg', outlineOffset: '2px' },
        _focusVisible: { outline: '2px solid', outlineColor: 'accent.focusRing', outlineOffset: '2px' },
    },
});

interface SwitchSettingProps {
    label: string;
    details?: string;
    checked: boolean;
    onChange: (value: boolean) => void;
}

const SwitchSetting = ({ label, details, checked, onChange }: SwitchSettingProps) => (
    <Switch.Root checked={checked} onCheckedChange={(e) => onChange(e.checked)} display="flex" justifyContent="space-between" gap="4">
        <Switch.HiddenInput />
        <Box>
            <Switch.Label>{label}</Switch.Label>
            {details && <AppText variant="secondary">{details}</AppText>}
        </Box>
        <Switch.Control>
            <Switch.Thumb />
        </Switch.Control>
    </Switch.Root>
);
