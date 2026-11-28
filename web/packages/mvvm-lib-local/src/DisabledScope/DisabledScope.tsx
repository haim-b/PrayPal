import { Box, BoxProps } from '@chakra-ui/react';
import React from 'react';

export interface DisabledScopeProps extends BoxProps { //StyleProps
    isDisabled: boolean;
    children: React.ReactNode;
}

const disableEvent = (e: React.SyntheticEvent) => {
    e.persist();

    e.preventDefault();
    e.stopPropagation();
};

export const DisabledScope = (props: DisabledScopeProps) => {
    const { isDisabled, ...rest } = props;

    return (
        <Box
            filter={isDisabled ? 'grayscale(1)' : undefined}
            transition='all 300ms linear'
            opacity={isDisabled ? 0.6 : undefined}
            pointerEvents={isDisabled ? 'none' : undefined}
            userSelect={isDisabled ? 'none' : undefined}
            onClick={isDisabled ? disableEvent : undefined}
            onKeyDown={isDisabled ? disableEvent : undefined}
            tabIndex={isDisabled ? -1 : undefined}
            aria-hidden={isDisabled}
            width='100%'
            height='100%'
            overflow='hidden'
            {...rest}
        >

            {props.children}
        </Box>);
};
