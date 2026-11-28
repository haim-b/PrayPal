import { createSlotRecipeContext, type HTMLChakraProps, type SlotRecipeProps } from '@chakra-ui/react';
import { observer } from 'mobx-react-lite';
import { bindCommand } from 'mvvm-mobx';
import { ChevronLeftIcon } from '../icons';
import { NO_LOADING_PROP_BINDING } from './command-binding';
import type { ListItemViewModel } from './ListItemViewModel';

const { withProvider, withContext } = createSlotRecipeContext({ key: 'itemsList' });

const List = withProvider<HTMLUListElement, HTMLChakraProps<'ul', SlotRecipeProps<'itemsList'>>>('ul', 'root');
const Item = withContext<HTMLLIElement, HTMLChakraProps<'li'>>('li', 'item');
const Row = withContext<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'row');
const RowButton = withContext<HTMLButtonElement, HTMLChakraProps<'button'>>('button', 'row');
const Body = withContext<HTMLDivElement, HTMLChakraProps<'div'>>('div', 'body');
const Title = withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'title');
const Subtitle = withContext<HTMLParagraphElement, HTMLChakraProps<'p'>>('p', 'subtitle');
const Indicator = withContext<HTMLSpanElement, HTMLChakraProps<'span'>>('span', 'indicator');

/** A list of rows; a row with a command opens something when tapped (the Xamarin `ListView` item templates). */
interface ItemsListViewProps {
    items: readonly ListItemViewModel[];
    /** `compact`: close rows without separators, as one group under a title. */
    density?: 'comfortable' | 'compact';
}

export const ItemsListView = observer(({ items, density }: ItemsListViewProps) => (
    <List density={density}>
        {items.map((item, index) => (
            <Item key={`${item.title}-${index}`}>
                {item.command ? (
                    <RowButton type="button" data-ripple {...bindCommand(item.command, item.parameter, NO_LOADING_PROP_BINDING)}>
                        <ItemText item={item} />
                        <Indicator>
                            <ChevronLeftIcon />
                        </Indicator>
                    </RowButton>
                ) : (
                    <Row>
                        <ItemText item={item} />
                    </Row>
                )}
            </Item>
        ))}
    </List>
));

const ItemText = ({ item }: { item: ListItemViewModel }) => (
    <Body>
        <Title>{item.title}</Title>
        {item.subtitle && <Subtitle>{item.subtitle}</Subtitle>}
    </Body>
);
