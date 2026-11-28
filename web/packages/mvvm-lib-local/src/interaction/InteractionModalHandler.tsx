import { KeyboardEvent } from 'react';
import { Button, CloseButton, Dialog, Portal } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import { InteractionRequest, bindCommand, InteractionManager, wireUpSingleConcurrentInteractionHandler, InteractionResponse, SingleConcurrentInteractionManager } from 'mvvm-mobx';
import { ViewModelPresenter } from '../ViewModelPresenter/ViewModelPresenter';
import { Notification } from './Notification';
import { MvvmBridge } from '../MvvmBridge';

export interface InteractionHandlerProps {
    interactionManager: InteractionManager & { interactionRequest: InteractionRequest | null, respond(interactionResponse?: string): void };
}

/** Shows the dialogs of a view model that owns an `interactionManager`, as every `PaneViewModelBase` does. */
export const ViewModelInteractions = ({ viewModel }: { viewModel: unknown }) => {
    const interactionManager = (viewModel as { interactionManager?: unknown } | null)?.interactionManager;
    return interactionManager instanceof SingleConcurrentInteractionManager
        ? <InteractionModalHandler interactionManager={interactionManager} />
        : null;
};

/** Elements that act on Enter themselves, such as a focused Cancel button. */
const handlesEnter = ({ target }: KeyboardEvent) =>
    target instanceof HTMLElement && (target.tagName === 'BUTTON' || target.tagName === 'A' || target.tagName === 'TEXTAREA');

export const InteractionModalHandler = observer((props: InteractionHandlerProps) => {
    const { interactionManager } = props;
    const { interactionRequest } = interactionManager;

    if (!interactionRequest) {
        return null;
    }

    if (interactionRequest instanceof Notification) {
        MvvmBridge.showNotification?.(interactionRequest);

        interactionManager.respond()
        
        return null;
    }

    const { isCancelable, onModalKeyDown } = wireUpSingleConcurrentInteractionHandler(props.interactionManager)!;
    // While a response's command runs, closing the dialog would hide the outcome of its operation.
    const isBusy = interactionRequest.responses?.some(({ command }) => command?.workingFlag?.isActive) ?? false;

    return (
        <Dialog.Root open size='md' scrollBehavior='inside' placement='center'>
            <Portal>
                <Dialog.Backdrop backdropFilter='blur(4px)' />
                <Dialog.Positioner>
                    <Dialog.Content minWidth='fit-content'
                        onKeyDown={e => {
                            // Keys pressed in a dialog, such as one the content opened on top, are not for whatever is beneath it.
                            e.stopPropagation();

                            if (e.key === 'Escape') {
                                if (isCancelable && !isBusy) {
                                    interactionManager.respond(interactionRequest.cancelActionId);
                                }
                                return;
                            }

                            if (!e.defaultPrevented && !handlesEnter(e)) {
                                onModalKeyDown(e);
                            }
                        }}
                    >
                        {interactionRequest.title &&
                            <Dialog.Header>
                                <ViewModelPresenter viewModel={interactionRequest.title} />
                            </Dialog.Header>
                        }

                        {isCancelable &&
                            <Dialog.CloseTrigger asChild>
                                <CloseButton size="sm" color='text' disabled={isBusy} onClick={() => interactionManager.respond(interactionRequest.cancelActionId)} />
                            </Dialog.CloseTrigger>}
                        <Dialog.Body>
                            <ViewModelPresenter viewModel={interactionRequest.content} data-testid='interactionContent' />
                            <ViewModelInteractions viewModel={interactionRequest.content} />
                        </Dialog.Body>

                        {interactionRequest.responses &&
                            <Dialog.Footer gap={3} padding={6} paddingTop={8} flexDirection='row'>
                                {interactionRequest.responses?.map(action => {
                                    //const icon = (action as InteractionAction)?.icon;
                                    //const Icon = icon && getIcon(icon);

                                    return (
                                        <Button
                                            key={action.id}
                                            variant={getActionButtonVariant(action, interactionRequest)}
                                            size='sm'
                                            onClick={() => interactionManager.respond(action.id)}
                                            {...(action.command && bindCommand(action.command!))}
                                            minW='7.5rem'
                                            loading={action.command?.workingFlag?.isActive}
                                            loadingText={action.title}
                                            //leftIcon={Icon && <Icon />}
                                            data-testid={'interactionActionButton_' + action.id}
                                        >
                                            {action.title}
                                        </Button>);
                                })}
                            </Dialog.Footer>}
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    );
});

function getActionButtonVariant(action: InteractionResponse, interactionRequest: InteractionRequest): any {
    if (action.id === interactionRequest.defaultActionId) {
        return 'primary';
    }

    return 'secondary';
}
