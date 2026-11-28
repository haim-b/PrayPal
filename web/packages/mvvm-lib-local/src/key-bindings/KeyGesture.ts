export type Modifier = 'ctrl' | 'alt' | 'shift' | 'meta';

type Letter =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'J'
  | 'K'
  | 'L'
  | 'M'
  | 'N'
  | 'O'
  | 'P'
  | 'Q'
  | 'R'
  | 'S'
  | 'T'
  | 'U'
  | 'V'
  | 'W'
  | 'X'
  | 'Y'
  | 'Z';
type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
type FunctionKey = `F${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12}`;
type NamedKey =
  | 'Enter'
  | 'Escape'
  | 'Delete'
  | 'Backspace'
  | 'Tab'
  | 'Space'
  | 'ArrowUp'
  | 'ArrowDown'
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'Home'
  | 'End'
  | 'PageUp'
  | 'PageDown';

export type Key = Letter | Digit | FunctionKey | NamedKey;

/** Modifiers in the order `ctrl+alt+shift+meta+`, each at most once. */
type Modifiers = `${'ctrl+' | ''}${'alt+' | ''}${'shift+' | ''}${'meta+' | ''}`;

/** A gesture such as `'shift+F'` or `'ctrl+shift+Delete'`. */
export type KeyGestureText = `${Modifiers}${Key}`;

const MODIFIERS: readonly Modifier[] = ['ctrl', 'alt', 'shift', 'meta'];

const MODIFIER_LABELS: Record<Modifier, string> = { ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Meta' };

/**
 * Letters, digits and Space are matched by physical key, so Shift and the keyboard layout don't change
 * them; Space's `event.key` is `' '`. A digit is either the one above the letters or the one on the keypad.
 */
const codesOf = (key: Key): readonly string[] | undefined => {
  if (/^[A-Z]$/.test(key)) {
    return [`Key${key}`];
  }
  if (/^[0-9]$/.test(key)) {
    return [`Digit${key}`, `Numpad${key}`];
  }
  return key === 'Space' ? ['Space'] : undefined;
};

/** A key with an exact set of modifiers. */
export class KeyGesture {
  private constructor(
    readonly key: Key,
    private readonly modifiers: ReadonlySet<Modifier>
  ) {}

  static parse(gesture: KeyGestureText): KeyGesture {
    const parts = gesture.split('+');
    const key = parts.pop() as Key;
    return new KeyGesture(key, new Set(parts as Modifier[]));
  }

  get hasCommandModifier(): boolean {
    return this.modifiers.has('ctrl') || this.modifiers.has('alt') || this.modifiers.has('meta');
  }

  get displayText(): string {
    const modifiers = MODIFIERS.filter((modifier) => this.modifiers.has(modifier));
    return [...modifiers.map((modifier) => MODIFIER_LABELS[modifier]), this.key].join('+');
  }

  matches(event: Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>): boolean {
    const pressed: Record<Modifier, boolean> = {
      ctrl: event.ctrlKey,
      alt: event.altKey,
      shift: event.shiftKey,
      meta: event.metaKey,
    };
    if (MODIFIERS.some((modifier) => pressed[modifier] !== this.modifiers.has(modifier))) {
      return false;
    }
    const codes = codesOf(this.key);
    return codes ? codes.includes(event.code) : event.key === this.key;
  }
}
