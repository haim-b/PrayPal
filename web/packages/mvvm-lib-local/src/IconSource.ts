import { KnownIcons } from './KnownIcons';

export interface IconSourceType {
  __brand?: string;
}

export interface UriSource extends IconSourceType {
  __brand: 'uriSource';
}
export interface KnownIconSource extends IconSourceType {
  __brand: 'knownIconSource';
}

/** Names an icon without depending on the view layer; views resolve it with `getIconFromSource`. */
export class IconSource<TType extends IconSourceType> {
  constructor(readonly source: TType extends KnownIconSource ? KnownIcons : string) {}

  static fromKnownIcon(knownIcon: KnownIcons) {
    return new IconSource<KnownIconSource>(knownIcon);
  }
}
