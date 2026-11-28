import { Collapsible } from '@chakra-ui/react';
import type { ReactNode } from 'react';

interface CollapsiblePanelProps {
    title: ReactNode;
    /** Controlled: with `onOpenChange`. */
    open?: boolean;
    /** Uncontrolled: how it starts. */
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Renders the content only once first opened. */
    lazyMount?: boolean;
    /** Removes the content when closed (with `lazyMount`: the content exists only while open). */
    unmountOnExit?: boolean;
    children: ReactNode;
}

/** A bordered panel whose accent title opens and closes it (the collapsible's `panel` variant in the theme). */
export const CollapsiblePanel = ({ title, open, defaultOpen, onOpenChange, lazyMount, unmountOnExit, children }: CollapsiblePanelProps) => (
    <Collapsible.Root
        variant="panel"
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(e) => onOpenChange?.(e.open)}
        lazyMount={lazyMount}
        unmountOnExit={unmountOnExit}
    >
        <Collapsible.Trigger>{title}</Collapsible.Trigger>
        <Collapsible.Content>{children}</Collapsible.Content>
    </Collapsible.Root>
);
