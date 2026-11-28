import { AcknowledgementRequiredException, UnauthenticatedException } from './Infra/exceptions';
import { translate } from './Infra/translate';
import { action } from 'mobx';
import { CounterFlag, Interact, InteractionManager, } from 'mvvm-mobx';
import { Logger } from 'logger-interface';
import { MvvmBridge } from './MvvmBridge';


export class PaneViewModelBase {
    public readonly workingFlag = new CounterFlag();

    constructor(
        public readonly interactionManager: InteractionManager,
        protected readonly logger: Logger
    ) {
    }

    /** Runs `fn` while the working flag is raised and reports failures to the user. */
    @action public async runLongWork(fn: () => Promise<void>, workIndicator?: CounterFlag): Promise<void> {
        try {
            using _ = (workIndicator ?? this.workingFlag).increment();
            await fn();
        } catch (error) {
            if (error instanceof AcknowledgementRequiredException) {
                throw error;
            }

            this.logger.error('Failed to run long work.', toError(error));

            // The user is being logged out; there is no one left to read an error.
            if (error instanceof UnauthenticatedException) {
                MvvmBridge.store?.dispatch({ type: 'LOGOUT_SUCCESS' });
                return;
            }

            await Interact.withOk(this.interactionManager, translate('app.common.Error'), toError(error).message);
        }
    }
}

export function toError(error: unknown): Error {
    return error instanceof Error ? error : new Error(String(error));
}
