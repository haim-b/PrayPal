import React from 'react';
import { TextProps, Flex, Text, Box, FlexProps } from '@chakra-ui/react';

interface FieldProps extends FlexProps {
    label: string;
    labelTextProps?: TextProps;
    children: React.ReactNode;
    orientation?: 'horizontal' | 'vertical';
    matchExternalGrid?: boolean;
}

/** A basic field of label + input, the input element supposed to be in the children, note that if the field requires validation handling
 * it means its part of a form and therefore 'FormField' should be used instead
 */
export const Field: React.FC<FieldProps> = ({ label, labelTextProps, children, orientation, matchExternalGrid, ...rest }) => {
    return (
        <Flex
            alignItems={orientation === 'vertical' ? undefined : 'baseline'}
            flexDirection={orientation === 'vertical' ? 'column' : 'row'}
            display={matchExternalGrid ? 'contents' : undefined}
            {...rest}>
            {label &&
                <Text
                    flex='1'
                    fontSize='1rem'
                    mb={orientation === 'vertical' ? 2 : undefined}
                    mt={orientation === 'vertical' ? undefined : 2.5}
                    whiteSpace='nowrap'
                    alignSelf='start'
                    {...labelTextProps}
                >
                    {label}
                </Text>}
            <Box flex='3'>
                {children}
            </Box>
        </Flex>
    );
};
