import { AspectRatio, Button, createSlotRecipeContext, Spinner, type AspectRatioProps, type HTMLChakraProps } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import type { PropsWithViewModel } from 'mvvm-lib';
import { bindCommand } from 'mvvm-mobx';
import { useCallback } from 'react';
import { t } from '../../../i18n';
import type { TefillinMirrorViewModel } from './TefillinMirrorViewModel';

const mirror = createSlotRecipeContext({ key: 'tefillinMirror' });
const Root = mirror.withProvider<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'root');
const Title = mirror.withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'title');
const Message = mirror.withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'message');
const Frame = mirror.withContext<HTMLDivElement, AspectRatioProps>(AspectRatio, 'frame');
const Video = mirror.withContext<HTMLVideoElement, HTMLChakraProps<'video'>>('video', 'video');
const Loading = mirror.withContext<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'loading');

export const TefillinMirrorView = observer(({ viewModel: vm }: PropsWithViewModel<TefillinMirrorViewModel>) => {
    const stream = vm.stream;
    // A stream can only be given to a video element through its DOM property.
    const attachStream = useCallback(
        (video: HTMLVideoElement | null) => {
            if (video && video.srcObject !== (stream ?? null)) {
                video.srcObject = stream ?? null;
            }
        },
        [stream],
    );
    const message = !vm.isSupported ? t('CameraNotSupported') : vm.errorMessage;

    return (
        <Root>
            <Title>{vm.title}</Title>

            {message ? (
                <>
                    <Message>{message}</Message>
                    {vm.isSupported && vm.canRetry && (
                        <Button variant="outline" size="sm" alignSelf="center" {...bindCommand(vm.retryCommand)}>
                            {t('app.common.tryAgain')}
                        </Button>
                    )}
                </>
            ) : (
                <Frame ratio={3 / 4}>
                    {vm.isOn ? (
                        <Video ref={attachStream} autoPlay playsInline muted />
                    ) : (
                        <Loading>
                            <Spinner color="inherit" />
                        </Loading>
                    )}
                </Frame>
            )}
        </Root>
    );
});
