import { Command } from 'mvvm-mobx';
import { KeyGesture, KeyGestureText } from './KeyGesture';

/** Runs `command` with `parameter` when `gesture` is pressed inside a `KeyBindingScope`. */
export interface KeyBinding<T = unknown> {
  gesture: KeyGesture;
  command: Command<T>;
  parameter: T;
}

export const keyBinding = <T>(gesture: KeyGestureText, command: Command<T>, parameter: T): KeyBinding<T> => ({
  gesture: KeyGesture.parse(gesture),
  command,
  parameter,
});
