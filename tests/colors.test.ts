import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Colors, SplashColors, type ThemeColor } from '../src/lib/colors.ts';

type Pair = [foreground: ThemeColor, backgrounds: ThemeColor[]];

const SURFACES: ThemeColor[] = ['background', 'backgroundElement', 'backgroundSelected'];

/** Yazi olarak kullanilan renkler ve uzerinde durduklari zeminler: en az 4.5:1. */
const TEXT: Pair[] = [
  ['text', SURFACES],
  ['textSecondary', SURFACES],
  ['accent', SURFACES],
  ['onAccent', ['accent']],
  // Yesil, secili satirda yazi olarak kullanilmaz (acik temada 4.29:1).
  ['good', ['backgroundElement']],
  ['caution', ['backgroundElement', 'backgroundSelected']],
  ['danger', SURFACES],
  ['error', [...SURFACES, 'errorSoft']],
  ['unknown', ['backgroundElement', 'backgroundSelected']],
];

/** Anlam tasiyan simge ve kenarliklar: en az 3:1. */
const SYMBOL: Pair[] = [
  ['good', ['backgroundElement', 'backgroundSelected']],
  ['caution', ['backgroundElement', 'backgroundSelected']],
  ['danger', ['backgroundElement', 'backgroundSelected']],
  ['unknown', ['backgroundElement', 'backgroundSelected']],
  ['error', ['errorSoft']],
  ['field', ['background', 'backgroundElement']],
  // Secilen yerin alan kenarligi.
  ['accent', ['background', 'backgroundElement']],
  // Lamba kapaliyken ve acikken; `lampIcon` varis noktasinin da cevresidir.
  ['lampIcon', ['lamp', 'backgroundElement']],
  ['onHighlight', ['highlight']],
];

/** Kontrast aranmayan renkler ve nedeni. */
const EXEMPT: Partial<Record<ThemeColor, string>> = {
  line: 'yalnizca sus olan ayirma cizgisi',
};

/** WCAG 2 kontrast orani. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const value = parseInt(hex.slice(i, i + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

function check(pairs: Pair[], minimum: number) {
  for (const mode of ['light', 'dark'] as const) {
    for (const [foreground, backgrounds] of pairs) {
      for (const background of backgrounds) {
        const ratio = contrast(Colors[mode][foreground], Colors[mode][background]);
        assert.ok(ratio >= minimum, `${mode}: ${foreground} / ${background} = ${ratio.toFixed(2)}`);
      }
    }
  }
}

test('kontrast hesabi bilinen degerleri verir', () => {
  assert.equal(contrast('#000000', '#FFFFFF'), 21);
  assert.equal(contrast('#FFFFFF', '#FFFFFF'), 1);
  assert.equal(contrast('#777777', '#FFFFFF').toFixed(2), '4.48');
});

test('yazilar iki temada da en az 4.5:1 kontrast verir', () => check(TEXT, 4.5));

test('simge ve kenarliklar iki temada da en az 3:1 kontrast verir', () => check(SYMBOL, 3));

test('acilis ekranindaki beyaz isim iki temada da okunur', () => {
  for (const color of Object.values(SplashColors)) assert.ok(contrast('#FFFFFF', color) >= 4.5, color);
});

test('her renk #RRGGBB bicimindedir ve bir kontrast listesinde ya da istisnalardadir', () => {
  const listed = new Set([...TEXT, ...SYMBOL].flatMap(([foreground, backgrounds]) => [foreground, ...backgrounds]));
  assert.deepEqual(Object.keys(Colors.light), Object.keys(Colors.dark));
  for (const mode of ['light', 'dark'] as const) {
    for (const [name, value] of Object.entries(Colors[mode])) {
      assert.match(value, /^#[0-9A-F]{6}$/, `${mode} ${name}`);
      const token = name as ThemeColor;
      assert.ok(listed.has(token) !== token in EXEMPT, `${name}: ya listede ya istisnada olmali`);
    }
  }
});
