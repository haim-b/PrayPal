import { Box } from '@chakra-ui/react';
import { Key, ReactNode, useRef } from 'react';
import { CSSTransition, SwitchTransition } from 'react-transition-group';
import './router-animations.css';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export type TransitionDirection = 'forward' | 'backwards';

const TRANSITION_DURATION_MS = 300;

interface ComponentsTransitionProps {
  /** A change of key slides the current content out and the new content in. */
  keyForTransition: Key | undefined;
  direction?: TransitionDirection;
  unmountOnExit?: boolean;
  children: ReactNode;
}

export const ComponentsTransition = ({
  keyForTransition,
  direction = 'forward',
  unmountOnExit,
  children,
}: ComponentsTransitionProps) => {
  const nodeRef = useRef<HTMLDivElement>(null);
  const animate = !usePrefersReducedMotion();
  return (
    <Box w="100%" h="100%" overflow="hidden" css={{ '--slide-direction': direction === 'backwards' ? -1 : 1 }}>
      <SwitchTransition>
        <CSSTransition
          key={keyForTransition}
          nodeRef={nodeRef}
          timeout={animate ? TRANSITION_DURATION_MS : 0}
          classNames={animate ? 'slide-fade' : ''}
          unmountOnExit={unmountOnExit}
        >
          <Box ref={nodeRef} w="100%" h="100%">
            {children}
          </Box>
        </CSSTransition>
      </SwitchTransition>
    </Box>
  );
};
