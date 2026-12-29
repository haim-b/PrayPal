import { SegmentGroup } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';

interface ChoiceProps<T extends string> {
    label: string;
    value: T;
    options: readonly { value: T; label: string }[];
    onChange: (value: T) => void;
}

/** A segmented button (Material's), for a choice of two or three. */
export const Choice = observer(<T extends string>({ label, value, options, onChange }: ChoiceProps<T>) => (
    <SegmentGroup.Root
        aria-label={label}
        value={value}
        onValueChange={(e) => e.value && onChange(e.value as T)}
        w="full"
        size="lg"
    >
        <SegmentGroup.Indicator bg="accent.subtle" />
        {options.map((option) => (
            <SegmentGroup.Item
                key={option.value}
                value={option.value}
                flex="1"
                justifyContent="center"
                _checked={{ color: 'accent.fg', fontWeight: 'semibold' }}
            >
                <SegmentGroup.ItemText>{option.label}</SegmentGroup.ItemText>
                <SegmentGroup.ItemHiddenInput />
            </SegmentGroup.Item>
        ))}
    </SegmentGroup.Root>
)) as <T extends string>(props: ChoiceProps<T>) => React.JSX.Element;
