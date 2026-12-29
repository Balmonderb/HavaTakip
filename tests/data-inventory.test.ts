/**
 * Gizlilik politikasi uygulamanin veriyle ne yaptigini anlatir. Bu dosya, politikanin anlattigi
 * bir sey degisince kirilir. Metnin dogrulugunu olcmez; onu inceleyen kisi okur.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

import { Window } from 'happy-dom';
import ts from 'typescript';

import { MAX_RECENT } from '../src/lib/history.ts';

const ROOT = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, ROOT), 'utf8');

/** Iki listeyi karsilastirir; hata, neyin degistigini ve ne yapilacagini soyler. */
function sameList(actual: Iterable<string>, expected: Iterable<string>, what: string, hint = '') {
  const now = new Set(actual);
  const known = new Set(expected);
  const added = [...now].filter((item) => !known.has(item));
  const removed = [...known].filter((item) => !now.has(item));
  assert.ok(
    added.length + removed.length === 0,
    `${what} degisti. Yeni: ${added.join(', ') || '-'}. Artik yok: ${removed.join(', ') || '-'}. ` +
      'Sirayla guncelleyin: gizlilik politikasi (docs/site/privacy, iki dil), App Store ve Google Play ' +
      'yanitlari (taslaklar: docs/sdlc/tasks/2026-12-23-privacy-policy), sonra bu testteki liste.' +
      hint
  );
}

const parser = new (new Window().DOMParser)();
function section(language: 'tr' | 'en', id: string): string {
  const page = parser.parseFromString(read(`docs/site/privacy/${language}/index.html`), 'text/html');
  const element = page.getElementById(id);
  assert.ok(element, `${language}: #${id} yok`);
  return element.textContent.replace(/\s+/g, ' ');
}

/** Politikanin iki dilinde de ilgili bolumde gecmesi gereken sozler. */
type Wording = { tr: string; en: string };
const same = (name: string): Wording => ({ tr: name, en: name });

function assertCovered(items: Record<string, Wording>, id: string) {
  for (const language of ['tr', 'en'] as const) {
    const text = section(language, id);
    for (const [item, wording] of Object.entries(items)) {
      assert.ok(text.includes(wording[language]), `${language} sayfasi, #${id}: ${item} icin "${wording[language]}" yok`);
    }
  }
}

const files = (folder: string, pattern: RegExp) =>
  readdirSync(new URL(folder, ROOT), { recursive: true, encoding: 'utf8' })
    .map((name) => `${folder}/${name.replaceAll('\\', '/')}`)
    .filter((path) => pattern.test(path) && !path.includes('/node_modules/'))
    .sort();

// Yorumlar soz dizimi agacinda yer almaz, bu yuzden taranmaz.
const sources = [...files('src', /\.[jt]sx?$/), ...files('modules', /\.[jt]sx?$/)].map((path) => ({
  path,
  tree: ts.createSourceFile(
    path,
    read(path),
    ts.ScriptTarget.Latest,
    true,
    /x$/.test(path) ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  ),
}));

function visit(node: ts.Node, see: (node: ts.Node) => void) {
  see(node);
  ts.forEachChild(node, (child) => visit(child, see));
}

const isText = (node: ts.Node): node is ts.LiteralLikeNode =>
  ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node) || ts.isJsxText(node);

// ---- Sunucular ----

const SHORT_LINKS = { tr: 'kısa Haritalar linkleri', en: 'short Maps links' };
const HOSTS: Record<string, Wording> = {
  'photon.komoot.io': same('Photon'),
  'routes.googleapis.com': same('Google Routes'),
  'router.project-osrm.org': same('OSRM'),
  'api.open-meteo.com': same('Open-Meteo'),
  'tile.openstreetmap.org': same('OpenStreetMap'),
  'docs.google.com': same('Google Forms'),
  'balmonderb.github.io': same('GitHub Pages'),
  'maps.app.goo.gl': SHORT_LINKS,
  'goo.gl': SHORT_LINKS,
  'maps.apple': SHORT_LINKS,
  // Yalnizca taninir, istek gitmez.
  'maps.apple.com': { tr: 'Uzun linkler cihazınızda okunur', en: 'Full links are read on your device' },
};
/** Sunucu adina benzeyen ama olmayan metinler. */
const NOT_HOSTS = ['routes.duration'];

/**
 * Metindeki sunucular; https disindaki adresler semasiyla, semasiz olanlar `//` ile, calisirken kurulan
 * adlar `${…}` ile doner.
 */
function hostsIn(node: ts.LiteralLikeNode): string[] {
  const { text } = node;
  if (/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(text)) return NOT_HOSTS.includes(text) ? [] : [text];
  const open = ts.isTemplateHead(node) || ts.isTemplateMiddle(node);
  // Semasiz adres ya metnin basindadir ya da metnin icinde noktali bir adla baslar (`src="//ornek.com"`).
  const pattern = /(?:\b([a-z][a-z0-9+.-]*):|(?<=^:?)|(?<=[\s"'(=])(?=\/\/[\w-]+\.))\/\/([^/\s"'<>?#\\]*)/gi;
  return [...text.matchAll(pattern)].map((match) => {
    const [address, scheme, host] = match;
    const unknown = host === '' || (open && match.index + address.length === text.length);
    return `${scheme === 'https' ? '' : scheme ? `${scheme}://` : '//'}${host}${unknown ? '${…}' : ''}`;
  });
}

test('koddaki her sunucu politikada adiyla gecer', () => {
  const hosts: string[] = [];
  for (const { tree } of sources) visit(tree, (node) => void (isText(node) && hosts.push(...hostsIn(node))));
  const hint = ' Metin bir sunucu degilse (ornegin noktali bir alan adi) yalnizca NOT_HOSTS listesine ekleyin.';
  sameList(hosts, Object.keys(HOSTS), 'Koddaki sunucular', hint);
  assertCovered(HOSTS, 'services');
  for (const path of files('src', /\.css$/)) assert.doesNotMatch(read(path), /\/\/[\w-]+\./, path);
});

// ---- Ag cagrilari (AC-24) ----

/** Cihaz disina istek gonderebilen ya da adres acan adlar; nerede gecerse gecsin sayilir. */
const NETWORK = new Set([
  'XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport', 'RTCPeerConnection', 'sendBeacon', 'importScripts',
  'openURL', 'openBrowserAsync', 'openAuthSessionAsync', 'MapView', 'tileLayer', 'WebView', 'iframe', 'prefetch',
  'requireNativeModule', 'requireOptionalNativeModule', 'NativeModules',
  // expo-sharing: paylasilan her adresi http.ts disinda kendisi acar.
  'getResolvedSharedPayloadsAsync', 'useIncomingShare',
]);
const NETWORK_FILES = [
  'src/lib/http.ts: fetch',
  'src/components/privacy-link.tsx: openURL',
  'src/components/privacy-link.tsx: openBrowserAsync',
  'src/components/route-map.tsx: MapView',
  'src/components/route-map.web.tsx: tileLayer',
  'modules/apple-routing/index.ts: requireOptionalNativeModule',
];
const GLOBALS = ['globalThis', 'window', 'global', 'self'];

const nameOf = (node: ts.Node): string | undefined =>
  ts.isIdentifier(node) || (ts.isStringLiteralLike(node) && ts.isElementAccessExpression(node.parent)) ? node.text : undefined;

/** `trip.ts` ve `route-estimate.ts` icindeki gibi `fetch` adli bir parametre mi? */
function isParameter(node: ts.Identifier): boolean {
  for (let parent: ts.Node = node.parent; parent; parent = parent.parent) {
    if (
      ts.isFunctionLike(parent) &&
      parent.parameters.some(({ name }) => ts.isIdentifier(name) && name.text === node.text)
    ) {
      return true;
    }
  }
  return false;
}

/** Yerlesik `fetch` ya da `window.open`; `status.fetch` gibi alanlar ve parametreler degil. */
function isGlobalCall(node: ts.Node): boolean {
  const { parent } = node;
  const owner =
    (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
    (ts.isElementAccessExpression(parent) && parent.argumentExpression === node)
      ? parent.expression.getText()
      : undefined;
  if (owner !== undefined) return GLOBALS.includes(owner);
  if (!ts.isIdentifier(node) || node.text !== 'fetch') return false;
  const isFieldName = (ts.isPropertyAssignment(parent) || ts.isPropertySignature(parent)) && parent.name === node;
  return !isFieldName && !isParameter(node);
}

test('AC-24: ag cagrisi yalnizca http.ts, haritalar, Apple modulu ve politika baglantisinda', () => {
  const found: string[] = [];
  for (const { path, tree } of sources) {
    visit(tree, (node) => {
      const name = nameOf(node);
      if (name === undefined) return;
      const counts = name === 'fetch' || name === 'open' ? isGlobalCall(node) : NETWORK.has(name);
      if (counts) found.push(`${path}: ${name}`);
    });
  }
  sameList(found, NETWORK_FILES, 'Ag cagrilari');
});

// ---- Cihazda saklananlar ----

const STORAGE_PACKAGE = '@react-native-async-storage/async-storage';
const STORAGE_KEYS: Record<string, Wording> = {
  'recent-trips': { tr: `Son ${MAX_RECENT} yolculuğunuz`, en: `Your last ${MAX_RECENT} trips` },
  language: { tr: 'seçtiğiniz dil', en: 'the language you chose' },
  'tutorial-seen': { tr: 'rehberi görüp görmediğiniz', en: 'whether you have seen the guide' },
  'widget-trip': { tr: 'Widget’ta yolculuk bulunabileceğini gösteren bir not', en: 'A note of whether the widget may hold a trip' },
};
const OTHER_STORAGE = new Set(['localStorage', 'sessionStorage', 'indexedDB', 'cookie', 'cookieStore', 'caches']);

/** Dosyanin AsyncStorage'da kullandigi anahtarlar; okunamayan kullanim `dosya: kod` olarak doner. */
function storageKeys({ path, tree }: (typeof sources)[number]): string[] {
  const constants = new Map<string, string>();
  const names = new Set<string>();
  const keys: string[] = [];
  visit(tree, (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const isConst = ts.isVariableDeclarationList(node.parent) && (node.parent.flags & ts.NodeFlags.Const) !== 0;
      if (isConst && ts.isStringLiteralLike(node.initializer)) constants.set(node.name.text, node.initializer.text);
    }
    if (ts.isStringLiteralLike(node) && node.text.startsWith(STORAGE_PACKAGE)) {
      const clause = ts.isImportDeclaration(node.parent) ? node.parent.importClause : undefined;
      if (clause?.name && !clause.namedBindings) names.add(clause.name.text);
      else keys.push(`${path}: ${node.parent.getText()}`);
    }
  });
  visit(tree, (node) => {
    if (!ts.isIdentifier(node) || !names.has(node.text) || ts.isImportClause(node.parent)) return;
    const call = node.parent.parent;
    const key =
      ts.isPropertyAccessExpression(node.parent) &&
      ['getItem', 'setItem', 'removeItem'].includes(node.parent.name.text) &&
      ts.isCallExpression(call)
        ? call.arguments[0]
        : undefined;
    const value = key && (ts.isStringLiteralLike(key) ? key.text : ts.isIdentifier(key) ? constants.get(key.text) : undefined);
    keys.push(value ?? `${path}: ${call.getText()}`);
  });
  return keys;
}

test('cihazda saklanan her kayit politikada anlatilir', () => {
  sameList(sources.flatMap(storageKeys), Object.keys(STORAGE_KEYS), 'AsyncStorage anahtarlari');
  assertCovered(STORAGE_KEYS, 'on-device');

  const other: string[] = [];
  for (const { path, tree } of sources) {
    visit(tree, (node) => {
      const name = nameOf(node);
      if (name !== undefined && OTHER_STORAGE.has(name)) other.push(`${path}: ${name}`);
    });
  }
  sameList(other, [], 'AsyncStorage disindaki depolar');
});

// ---- Paketler, izinler ve yerel kod ----

const DEPENDENCIES = [
  '@expo/ui',
  '@react-native-async-storage/async-storage',
  'expo',
  'expo-constants',
  'expo-device',
  'expo-font',
  'expo-glass-effect',
  'expo-image',
  'expo-linking',
  'expo-localization',
  'expo-router',
  'expo-sharing',
  'expo-splash-screen',
  'expo-status-bar',
  'expo-symbols',
  'expo-system-ui',
  'expo-web-browser',
  'expo-widgets',
  'leaflet',
  'react',
  'react-dom',
  'react-native',
  'react-native-gesture-handler',
  'react-native-maps',
  'react-native-reanimated',
  'react-native-safe-area-context',
  'react-native-screens',
  'react-native-web',
  'react-native-worklets',
];

test('paket listesi degismedi: yeni bir paket kendisi veri toplayabilir', () => {
  const { dependencies } = JSON.parse(read('package.json')) as { dependencies: Record<string, string> };
  sameList(Object.keys(dependencies), DEPENDENCIES, 'package.json paketleri');

  // Baska bir paketle birlikte kurulan paketler listede yoktur ama yine de kullanilabilir.
  const imported = sources.flatMap(({ tree }) =>
    ts
      .preProcessFile(tree.text)
      .importedFiles.map(({ fileName }) => fileName)
      .filter((name) => !/^(\.|@\/)/.test(name))
      .map((name) => name.split('/').slice(0, name.startsWith('@') ? 2 : 1).join('/'))
  );
  const unlisted = imported.filter((name) => !DEPENDENCIES.includes(name));
  sameList(unlisted, ['expo-modules-core'], 'package.json listesinde olmadan kullanilan paketler');
});

test('uygulama ayarlari izin istemez, yedek ayarini degistirmez', () => {
  for (const path of ['app.json', 'app.config.js']) {
    const found = read(path).match(/\w*UsageDescription|\w*(?<!blocked)permissions?\b|android\.permission\.\w+/gi) ?? [];
    sameList(found, [], `${path} icindeki izinler`);
    // Politika, iPhone yedeginde son yolculuklarin ve ayarlarin bulunmadigini soyler.
    const backup = read(path).match(/RCTAsyncStorageExcludeFromBackup/g) ?? [];
    sameList(backup, [], `${path} icindeki iPhone yedek ayari`);
  }
  const appConfig = createRequire(import.meta.url)('../app.config.js') as (input: object) => {
    android: { allowBackup?: boolean };
  };
  const { expo } = JSON.parse(read('app.json')) as { expo: object };
  // Politika, Android yedeginin yolculuklari icerebilecegini soyler.
  assert.equal(appConfig({ config: expo }).android.allowBackup, undefined, 'yedek ayari degisti: politikayi guncelleyin');
});

test('kod konum ya da mikrofon kullanmaz', () => {
  const sensors = /^(geolocation|(shows|follows)UserLocation|getUserMedia|mediaDevices|(webkit)?SpeechRecognition|PermissionsAndroid)$/;
  const found: string[] = [];
  for (const { path, tree } of sources) {
    visit(tree, (node) => {
      const name = nameOf(node);
      if (name !== undefined && sensors.test(name)) found.push(`${path}: ${name}`);
    });
  }
  sameList(found, [], 'Konum ve mikrofon kullanimi');
});

test('yerel modul yalnizca Apple rotasi: kendi agi, deposu, konumu ya da mikrofonu yok', () => {
  const native = files('modules', /\.(swift|m|mm|h|kt|java)$/);
  sameList(native, ['modules/apple-routing/ios/AppleRoutingModule.swift'], 'Yerel kod dosyalari');
  for (const path of native) {
    const found = read(path).match(/URLSession|URLRequest|https?:\/\/|UserDefaults|FileManager|CLLocationManager|AVAudio\w*|SFSpeech\w*/g);
    sameList(found ?? [], [], path);
  }
});
