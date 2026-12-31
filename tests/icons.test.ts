import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { weatherIcon } from '../src/lib/weather.ts';

const url = (path: string) => new URL(`../${path}`, import.meta.url);
const source = (path: string) => readFileSync(url(path), 'utf8');

/** Bilesendeki `ad: require('@/assets/images/<klasor>/<dosya>.png')` satirlari. */
const required = (text: string, folder: string) =>
  [...text.matchAll(new RegExp(`(\\w+): require\\('@/assets/images/${folder}/([\\w-]+\\.png)'\\)`, 'g'))].map(
    ([, name, file]) => ({ name, file })
  );

/** Klasordeki dosyalar tam olarak kullanilanlardir; hepsi kare, saydam ve ayni boyuttadir. */
function checkFolder(folder: string, files: string[], size: number) {
  assert.deepEqual(readdirSync(url(`assets/images/${folder}`)).sort(), [...files].sort());
  for (const file of files) {
    const data = readFileSync(url(`assets/images/${folder}/${file}`));
    assert.equal(data.toString('latin1', 1, 4), 'PNG', file);
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [size, size], file);
    assert.ok([4, 6].includes(data[25]) || data.includes('tRNS'), `${file} saydam degil`);
  }
}

test('her hava simgesinin acik ve koyu dosyasi vardir ve adiyla eslesir', () => {
  const names = new Set<string>([weatherIcon(null)]);
  for (let code = 0; code <= 99; code++) {
    for (const isDay of [true, false]) {
      names.add(
        weatherIcon({
          code, isDay, temperature: 20, precipitation: 0, precipitationProbability: 0,
          snowfall: 0, gusts: 0, visibility: 20000,
        })
      );
    }
  }
  assert.equal(names.size, 19);

  const [light, dark] = source('src/components/weather-icon.tsx').split('  dark: {');
  const expected = (suffix: string) =>
    [...names]
      .map((name) => ({ name, file: `${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}${suffix}.png` }))
      .sort((a, b) => a.name.localeCompare(b.name));
  const actual = (text: string) => required(text, 'weather').sort((a, b) => a.name.localeCompare(b.name));
  assert.deepEqual(actual(light), expected(''));
  assert.deepEqual(actual(dark), expected('-dark'));
  checkFolder('weather', [...expected(''), ...expected('-dark')].map(({ file }) => file), 144);
});

test('dugme ve uyari simgelerinin dosyalari vardir ve adiyla eslesir', () => {
  const icons = required(source('src/components/icon.tsx'), 'ui');
  assert.equal(icons.length, 13);
  for (const { name, file } of icons) assert.equal(file, `${name}.png`);
  checkFolder('ui', icons.map(({ file }) => file), 96);
});
