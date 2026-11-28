import { Command } from 'mvvm-mobx';
import { useContext } from 'react';
import { KeyBindingsContext } from './KeyBindingScope';
import { KeyGesture } from './KeyGesture';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;

const isSameParameter = (a: unknown, b: unknown): boolean => {
  if (a === b) {
    return true;
  }
  if (!isPlainObject(a) || !isPlainObject(b)) {
    return false;
  }
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
};

/** The gesture bound to `command` with `parameter` in the nearest `KeyBindingScope`, if any. */
export function useKeyGesture<T>(command: Command<T>, parameter: T): KeyGesture | undefined {
  const bindings = useContext(KeyBindingsContext);
  return bindings.find((binding) => binding.command === command && isSameParameter(binding.parameter, parameter))
    ?.gesture;
}
