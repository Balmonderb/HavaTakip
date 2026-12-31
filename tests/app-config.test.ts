import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

type Manifest = { manifest: { application: { activity: { $: Record<string, string> }[] }[] } };
type Mod = (config: object) => Promise<{ modResults: Manifest }>;
type Plugin = (config: object) => { mods: { android: { manifest: Mod } } };

const appConfig = createRequire(import.meta.url)('../app.config.js') as (input: object) => { plugins: unknown[] };
const { expo } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')) as { expo: object };

/** Uygulamanin ayarindaki eklentiyi, prebuild yapmadan kucuk bir manifeste uygular. */
async function configChanges(before: string | undefined, times = 1): Promise<string[]> {
  const plugin = appConfig({ config: expo }).plugins.find(
    (item): item is Plugin => typeof item === 'function' && item.name === 'withSizeChanges'
  );
  assert.ok(plugin, 'withSizeChanges eklenti listesinde olmali');
  const activity = {
    $: { 'android:name': '.MainActivity', ...(before !== undefined && { 'android:configChanges': before }) },
    'intent-filter': [
      {
        action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
        category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
      },
    ],
  };
  let modResults: Manifest = {
    manifest: { application: [{ $: { 'android:name': '.MainApplication' }, activity: [activity] } as { activity: (typeof activity)[] }] },
  };
  for (let i = 0; i < times; i++) {
    const config = plugin({ name: 'HavaTakip', slug: 'HavaTakip' });
    ({ modResults } = await config.mods.android.manifest({ ...config, modResults, modRequest: {} }));
  }
  return modResults.manifest.application[0].activity[0].$['android:configChanges'].split('|');
}

// Expo sablonunun ana etkinlige yazdigi degerler.
const TEMPLATE = ['keyboard', 'keyboardHidden', 'orientation', 'screenSize', 'screenLayout', 'uiMode', 'smallestScreenSize'];

test('Android: yazi ve ekran boyutu degisikligi eklenir, onceki degerler kalir', async () => {
  assert.deepEqual(await configChanges(TEMPLATE.join('|')), [...TEMPLATE, 'fontScale', 'density']);
});

test('Android: degerler ikinci kez ya da zaten varken tekrarlanmaz', async () => {
  assert.deepEqual(await configChanges(TEMPLATE.join('|'), 2), [...TEMPLATE, 'fontScale', 'density']);
  assert.deepEqual(await configChanges('density|uiMode'), ['density', 'uiMode', 'fontScale']);
  assert.deepEqual(await configChanges(undefined), ['fontScale', 'density']);
});

type PrivacyManifest = {
  NSPrivacyAccessedAPITypes?: { NSPrivacyAccessedAPIType: string; NSPrivacyAccessedAPITypeReasons: string[] }[];
};

test('iOS: gizlilik bildirimi ortak depo nedenini ekler, onceki nedenler kalir', () => {
  const { ios } = appConfig({ config: expo }) as unknown as { ios: { privacyManifests: PrivacyManifest } };
  const { mergePrivacyInfo } = (
    createRequire(import.meta.url)('expo/config-plugins') as {
      IOSConfig: { PrivacyInfo: { mergePrivacyInfo: (existing: PrivacyManifest, added: PrivacyManifest) => PrivacyManifest } };
    }
  ).IOSConfig.PrivacyInfo;
  const reasons = (manifest: PrivacyManifest) =>
    Object.fromEntries(
      (manifest.NSPrivacyAccessedAPITypes ?? []).map((item) => [
        item.NSPrivacyAccessedAPIType,
        item.NSPrivacyAccessedAPITypeReasons,
      ])
    );
  const userDefaults = 'NSPrivacyAccessedAPICategoryUserDefaults';
  const fileTimestamp = 'NSPrivacyAccessedAPICategoryFileTimestamp';

  // Widget ve paylasim, uygulama grubunun ortak UserDefaults deposunu kullanir (1C8F.1).
  assert.deepEqual(ios.privacyManifests, {
    NSPrivacyAccessedAPITypes: [{ NSPrivacyAccessedAPIType: userDefaults, NSPrivacyAccessedAPITypeReasons: ['1C8F.1'] }],
  });

  // Expo'nun prebuild sirasinda kullandigi birlestirme; ikinci prebuild nedeni tekrarlamaz.
  const existing: PrivacyManifest = {
    NSPrivacyAccessedAPITypes: [
      { NSPrivacyAccessedAPIType: userDefaults, NSPrivacyAccessedAPITypeReasons: ['CA92.1'] },
      { NSPrivacyAccessedAPIType: fileTimestamp, NSPrivacyAccessedAPITypeReasons: ['C617.1'] },
    ],
  };
  const once = mergePrivacyInfo(existing, ios.privacyManifests);
  const expected = { [userDefaults]: ['CA92.1', '1C8F.1'], [fileTimestamp]: ['C617.1'] };
  assert.deepEqual(reasons(once), expected);
  assert.deepEqual(reasons(mergePrivacyInfo(once, ios.privacyManifests)), expected);
});
