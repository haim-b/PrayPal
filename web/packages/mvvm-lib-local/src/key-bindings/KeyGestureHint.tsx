import { Menu } from '@chakra-ui/react';
import { Command } from 'mvvm-mobx';
import { useKeyGesture } from './useKeyGesture';

interface KeyGestureHintProps<T> {
  command: Command<T>;
  parameter: T;
}

/** The shortcut of a menu item: the gesture bound to the item's command and parameter, if any. */
export const KeyGestureHint = <T,>({ command, parameter }: KeyGestureHintProps<T>) => {
  const gesture = useKeyGesture(command, parameter);
  return gesture ? <Menu.ItemCommand>{gesture.displayText}</Menu.ItemCommand> : null;
};
