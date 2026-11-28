import { Button, Flex } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import { ActionArray, PropsWithViewModel } from 'mvvm-lib';
import { bindCommand } from 'mvvm-mobx';
import { MvvmBridge } from '../MvvmBridge';

export const ActionArrayPresenter = observer((props: PropsWithViewModel<ActionArray>) => {
    return (
        <Flex gap={3} justifyContent='end' flex={1}>
            {props.viewModel.actions.map((action) => {
                const Icon = action.icon ? MvvmBridge.getIcon?.(action.icon) : undefined;

                return (
                    <Button key={action.id} {...bindCommand(action.command)} variant={action.id === props.viewModel.mainActionId ? undefined : 'secondary'} data-testid={action.id + '_action'}>
                        {Icon && <Icon h={5} w={5} />}
                        {action.title}
                    </Button>)
            })}
        </Flex>
    );
});
