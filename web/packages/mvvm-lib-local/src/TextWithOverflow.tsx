import { Text, TextProps } from '@chakra-ui/react';
import { Tooltip } from './Infra/Tooltip';

const NON_BREAKING_WHITE_SPACE = '\u00A0';

export const TextWithOverflow = ({ occupyHeightWhenEmpty, ...props }: {occupyHeightWhenEmpty?: boolean} & TextProps) => (
    <Tooltip content={props.children} disabled={!props.children}>
        <Text overflowWrap='break-word' {...props}>
            {props.children || (occupyHeightWhenEmpty ? NON_BREAKING_WHITE_SPACE : props.children)}
        </Text>
    </Tooltip>
);
