import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SplashColors } from '../src/lib/colors.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));
const { expo } = JSON.parse(read('app.json').toString('utf8'));
const splash = expo.plugins.find((plugin: unknown) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen')[1];
const adaptive = expo.android.adaptiveIcon;

/** PNG basligindan boyut ve saydamlik (renk turu 4 ve 6 alfa kanali tasir, tRNS saydam renk tanimlar). */
function png(path: string) {
  const data = read(path);
  assert.equal(data.toString('latin1', 1, 4), 'PNG', path);
  return {
    width: data.readUInt32BE(16),
    height: data.readUInt32BE(20),
    transparent: [4, 6].includes(data[25]) || data.includes('tRNS'),
  };
}

test('acilis renkleri app.json ve acilis ekraninda aynidir', () => {
  assert.deepEqual(SplashColors, { light: '#7A2F86', dark: '#1C1226' });
  assert.equal(splash.backgroundColor, SplashColors.light);
  assert.equal(splash.dark.backgroundColor, SplashColors.dark);
  assert.equal(splash.dark.image, splash.image);

  const screen = read('src/components/opening-screen.tsx').toString('utf8');
  assert.match(screen, /backgroundColor = SplashColors\[/);
  assert.doesNotMatch(screen, /backgroundColor: ?['"]/);
  assert.ok(screen.includes(`logo: { width: ${splash.imageWidth}, height: ${splash.imageWidth} }`));
  assert.ok(screen.includes(splash.image.replace('./', '@/')));
});

test('uygulama simgesi 1024 x 1024 ve saydam degil', () => {
  assert.deepEqual(png(expo.icon), { width: 1024, height: 1024, transparent: false });
});

test('Android simgesinin zemin, on ve tek renk katmanlari ayni boyuttadir', () => {
  for (const layer of [adaptive.backgroundImage, adaptive.foregroundImage, adaptive.monochromeImage]) {
    const { width, height } = png(layer);
    assert.deepEqual([width, height], [1024, 1024], layer);
  }
  assert.ok(png(adaptive.foregroundImage).transparent);
  assert.ok(png(adaptive.monochromeImage).transparent);
});

test('acilis, favicon ve ust cubuk logosu dosyalari var ve kare', () => {
  for (const path of [splash.image, expo.web.favicon, 'assets/images/logo.png']) {
    const { width, height, transparent } = png(path);
    assert.equal(width, height, path);
    assert.ok(transparent, path);
  }
});
