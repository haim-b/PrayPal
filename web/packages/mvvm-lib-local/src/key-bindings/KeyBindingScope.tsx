import { Box, BoxProps } from '@chakra-ui/react';
import { createContext, KeyboardEvent } from 'react';
import { KeyBinding } from './KeyBinding';

export const KeyBindingsContext = createContext<readonly KeyBinding[]>([]);

/** Inputs that take no typed text, so a plain key pressed on them can still be a gesture. */
const NON_TEXT_INPUT_TYPES: ReadonlySet<string> = new Set(['radio', 'checkbox', 'button', 'submit', 'reset', 'range']);

const isTyping = ({ target }: KeyboardEvent) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.tagName === 'TEXTAREA' ||
    (target instanceof HTMLInputElement && !NON_TEXT_INPUT_TYPES.has(target.type)));

interface KeyBindingScopeProps extends BoxProps {
  /** Memoize these: a new array re-renders every `useKeyGesture` inside the scope. */
  bindings: readonly KeyBinding[];
}

/**
 * Runs the bound command of a key pressed while focus is inside it, and tells the views inside it
 * which gestures are bound, so they can show them.
 */
export const KeyBindingScope = ({ bindings, children, onKeyDown, ...boxProps }: KeyBindingScopeProps) => {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    // A gesture without Ctrl, Alt or Meta types text in a field.
    const binding = bindings.find(
      ({ gesture }) => gesture.matches(event) && (gesture.hasCommandModifier || !isTyping(event))
    );
    if (!binding) {
      return;
    }
    event.preventDefault();
    if (binding.command.canExecute(binding.parameter)) {
      binding.command.execute(binding.parameter);
    }
  };

  return (
    <Box tabIndex={-1} outline="none" {...boxProps} onKeyDown={handleKeyDown}>
      <KeyBindingsContext.Provider value={bindings}>{children}</KeyBindingsContext.Provider>
    </Box>
  );
};
