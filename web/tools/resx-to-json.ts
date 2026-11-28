/**
 * Converts the Xamarin app's .resx text resources to JSON.
 *
 *   npm run texts            (from web/)
 *
 * Outputs (committed):
 *   packages/content/src/texts/<Name>.json   prayer texts, Psalms, the five Torah books,
 *                                            and AppResources/CommonResources (titles used by the documents)
 *   app/src/i18n/he.json                     UI strings (AppResources + CommonResources)
 *
 * Values are kept exactly as .NET's ResXResourceReader returns them (XML line-ending
 * normalization only, no trimming), so the golden tests can compare text 1:1.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser } from 'fast-xml-parser';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(webRoot, '..');

const contentTexts = [
  '4J/4J/Resources/PrayersSfard.resx',
  '4J/4J/Resources/PrayersAshkenaz.resx',
  '4J/4J/Resources/PrayersEdotMizrach.resx',
  '4J/4J/Resources/PrayersBaladi.resx',
  '4J/4J/Resources/Psalms.resx',
  '4J/4J/Resources/Genesis.resx',
  '4J/4J/Resources/Exodus.resx',
  '4J/4J/Resources/Leviticus.resx',
  '4J/4J/Resources/Numbers.resx',
  '4J/4J/Resources/Deuteronomy.resx',
];

const uiTexts = ['4J/4J/Resources/AppResources.resx', 'App4J.Common/Resources/CommonResources.resx'];

// Not converted: 4J/4J/Resources/LocalResources.resx (unused) and
// 4J/4J/Content/Prayers/Shacharit/PrayersBaladi.resx (stray copy).

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: false,
  parseTagValue: false,
  parseAttributeValue: false,
  htmlEntities: true,
  isArray: (name) => name === 'data',
});

interface ResxData {
  '@_name': string;
  '@_type'?: string;
  '@_mimetype'?: string;
  value?: string | { '#text'?: string };
}

function readResx(relativePath: string): Record<string, string> {
  const xml = readFileSync(join(repoRoot, relativePath), 'utf8');
  const doc = parser.parse(xml) as { root: { data?: ResxData[] } };
  const result: Record<string, string> = {};

  for (const data of doc.root.data ?? []) {
    if (data['@_type'] || data['@_mimetype']) {
      throw new Error(`${relativePath}: non-string resource "${data['@_name']}" is not supported.`);
    }
    const raw = typeof data.value === 'string' ? data.value : (data.value?.['#text'] ?? '');
    result[data['@_name']] = raw.replace(/\r\n?/g, '\n');
  }

  return result;
}

function nameOf(relativePath: string): string {
  return relativePath.split('/').pop()!.replace(/\.resx$/, '');
}

function writeJson(path: string, value: Record<string, string>): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n', 'utf8');
  console.log(`${path} (${Object.keys(value).length} keys)`);
}

for (const file of contentTexts) {
  writeJson(join(webRoot, 'packages/content/src/texts', `${nameOf(file)}.json`), readResx(file));
}

const ui: Record<string, string> = {};
for (const file of uiTexts) {
  const texts = readResx(file);
  // The prayer documents use these titles too, so the content package gets its own copy.
  writeJson(join(webRoot, 'packages/content/src/texts', `${nameOf(file)}.json`), texts);
  for (const [key, value] of Object.entries(texts)) {
    if (key in ui && ui[key] !== value) {
      throw new Error(`UI string "${key}" differs between resource files.`);
    }
    ui[key] = value;
  }
}
writeJson(join(webRoot, 'app/src/i18n/he.json'), ui);

// Texts that were C# string literals (verbatim @"..." strings: "" is a quote, line breaks are kept).
function readVerbatimString(relativePath: string, startMarker: string, endMarker: string): string {
  const source = readFileSync(join(repoRoot, relativePath), 'utf8');
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) {
    throw new Error(`${relativePath}: could not find the text literal.`);
  }
  return source.slice(start + startMarker.length, end).replace(/""/g, '"').replace(/\r\n?/g, '\n');
}

writeJson(join(webRoot, 'packages/content/src/texts/Books.json'), {
  IggerretHaramban: readVerbatimString('4J/4J/Content/Books/IggerretHaramban.cs', 'Add(@"', '", null, false);'),
});
