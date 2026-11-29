import { Button, createSlotRecipeContext, type HTMLChakraProps } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { bindCommand } from 'mvvm-mobx';
import type { CSSProperties } from 'react';
import { t } from '../../../i18n';
import { Notice } from '../../common/Notice';
import { CompassIcon, DirectionArrowIcon } from '../../icons';
import type { CompassViewModel } from './CompassViewModel';

const compass = createSlotRecipeContext({ key: 'compass' });
const Root = compass.withProvider<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'root');
const Dial = compass.withContext<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'dial');
const Arrow = compass.withContext<HTMLSpanElement, HTMLChakraProps<'span'>>('span', 'arrow');
const Placeholder = compass.withContext<HTMLSpanElement, HTMLChakraProps<'span'>>('span', 'placeholder');
const Hint = compass.withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'hint');

/** The arrow to the Temple Mount, or the reason it can't be shown (with a button to allow what it lacks). It fits the width of wherever it is shown. */
export const CompassView = observer(({ viewModel: vm }: PropsWithViewModel<CompassViewModel>) => (
    <Root>
        {vm.errorMessage && <Notice status="warning">{vm.errorMessage}</Notice>}
        {vm.missingPermission && (
            <Button variant="primary" {...bindCommand(vm.allowCommand)}>
                {t('AllowAccess')}
            </Button>
        )}

        <Dial aria-hidden>
            {vm.angle !== undefined ? (
                <Arrow style={{ '--compass-angle': `${vm.angle}deg` } as CSSProperties}>
                    <DirectionArrowIcon />
                </Arrow>
            ) : (
                <Placeholder>
                    <CompassIcon />
                </Placeholder>
            )}
        </Dial>

        {vm.angle !== undefined && vm.needsCalibration && <Hint>{t('CalibrateCompassInstruction')}</Hint>}
    </Root>
));
