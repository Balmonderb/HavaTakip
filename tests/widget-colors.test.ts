import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Colors, type ThemeColor } from '../src/lib/colors.ts';
import { EMPTY_WIDGET, type TripWidgetProps } from '../src/lib/widget-data.ts';

const PLATFORMS = ['android', 'ios'] as const;
type Platform = (typeof PLATFORMS)[number];
type Mode = 'light' | 'dark';

const sourceOf = (platform: Platform) =>
  readFileSync(new URL(`../src/widgets/trip-widget.${platform}.tsx`, import.meta.url), 'utf8');

/** 67e5089 surumunun widget'a yazdigi veri: guncellemeden sonra widget'ta hala bu durur. */
const saved = (
  JSON.parse(readFileSync(new URL('./fixtures/expected-texts.json', import.meta.url), 'utf8')) as {
    expected: { tr: Record<string, { widget: { props: TripWidgetProps }[] }> };
  }
).expected.tr;

type Modifier = { name: string; args: unknown[] };
type Element = { type: string; props: Record<string, unknown>; children: unknown[] };
type Drawn = { text: string; color: unknown };

/** Widget'i cizer; her yaziyi rengiyle, zemini ayri dondurur. */
function draw(platform: Platform, props: unknown, environment: { colorScheme?: Mode; widgetFamily?: string }) {
  const ts = createRequire(import.meta.url)('typescript') as typeof import('typescript');
  const code = ts
    .transpileModule(sourceOf(platform), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, jsxFactory: 'h' },
    })
    .outputText;
  const names = [...code.matchAll(/^import\s*\{([\s\S]*?)\}\s*from\s*'(@expo\/ui[^']*)';/gm)].flatMap(([, list, from]) =>
    list.split(',').map((name) => ({ name: name.trim(), modifier: from.endsWith('/modifiers') }))
  ).filter(({ name }) => name);
  const body = code.replace(/^import[\s\S]*?from\s*'[^']+';/gm, '').replace('export default', 'return');
  const layout = new Function('h', 'createWidget', 'EMPTY_WIDGET', ...names.map(({ name }) => name), body)(
    (type: string, elementProps: Element['props'] | null, ...children: unknown[]): Element => ({
      type,
      props: elementProps ?? {},
      children,
    }),
    (_name: string, widget: unknown) => widget,
    EMPTY_WIDGET,
    ...names.map(({ name, modifier }) => (modifier ? (...args: unknown[]): Modifier => ({ name, args }) : name))
  ) as (props: unknown, environment: unknown) => Element;

  const argument = (element: Element, name: string) =>
    (element.props.modifiers as Modifier[] | undefined)?.find((modifier) => modifier.name === name)?.args[0];
  const collect = (node: unknown): Drawn[] => {
    if (Array.isArray(node)) return node.flatMap(collect);
    if (!node || typeof node !== 'object') return [];
    const element = node as Element;
    if (element.type !== 'Text') return collect(element.children);
    return [{ text: element.children.join(''), color: element.props.color ?? argument(element, 'foregroundStyle') }];
  };
  const root = layout(props, environment);
  return {
    background: argument(root, platform === 'ios' ? 'containerBackground' : 'background'),
    texts: collect(root),
  };
}

test('widget renkleri tema renkleriyle aynidir ve baska renk yoktur', () => {
  for (const platform of PLATFORMS) {
    let rest = sourceOf(platform);
    for (const mode of ['light', 'dark'] as const) {
      const literal = new RegExp(`const ${mode} = \\{([^}]*)\\};`).exec(rest);
      assert.ok(literal, `${platform} ${mode}`);
      const colors = [...literal[1].matchAll(/(\w+): '([^']+)'/g)];
      assert.equal(colors.length, 7, `${platform} ${mode}`);
      for (const [, name, value] of colors) {
        assert.equal(value, Colors[mode][name as ThemeColor], `${platform} ${mode} ${name}`);
      }
      rest = rest.replace(literal[0], '');
    }
    assert.doesNotMatch(rest, /#[0-9a-f]{3,8}\b|PlatformColor/i, platform);
  }
});

test('her yazi ve zemin, bos durumda da, secili temanin rengini alir', () => {
  for (const platform of PLATFORMS) {
    for (const mode of ['light', 'dark'] as const) {
      for (const widgetFamily of ['systemSmall', 'systemMedium']) {
        for (const props of [saved.oneOfEach.widget[0].props, EMPTY_WIDGET, undefined]) {
          const { background, texts } = draw(platform, props, { colorScheme: mode, widgetFamily });
          const { text, textSecondary, good, caution, danger, unknown, backgroundElement } = Colors[mode];
          assert.equal(background, backgroundElement);
          assert.ok(texts.length >= 2);
          assert.equal(texts[0].color, text);
          for (const { text: content, color } of texts) {
            assert.ok(
              ([text, textSecondary, good, caution, danger, unknown] as unknown[]).includes(color),
              `${platform} ${mode} ${widgetFamily}: ${content}`
            );
          }
        }
      }
    }
  }
});

test('eski surumun verisiyle: uyari saatlerinin onunde isaret var, icerik ve iki tarih ayni', () => {
  const SIGNS = { good: '', caution: '⚠️ ', danger: '🛑 ', unknown: '' };
  const seen = new Set<string>();
  for (const { widget } of Object.values(saved)) {
    for (const { props } of widget) {
      for (const platform of PLATFORMS) {
        const { texts } = draw(platform, props, { colorScheme: 'light', widgetFamily: 'systemMedium' });
        const rows = platform === 'android' ? props.rows.slice(0, 4) : props.rows;
        rows.forEach(({ severity }) => seen.add(severity));
        assert.deepEqual(
          texts.map(({ text }) => text),
          [
            props.title,
            props.subtitle,
            props.status,
            ...rows.flatMap(({ time, icon, temperature, severity }) => {
              const when = SIGNS[severity] + time;
              return platform === 'android' ? [when, `${icon} ${temperature}`] : [when, icon, temperature];
            }),
            props.updated,
          ].filter(Boolean),
          platform
        );
      }
    }
  }
  assert.deepEqual([...seen].sort(), ['caution', 'danger', 'good', 'unknown']);
});

test('kucuk iPhone widget\'inda satir isareti yoktur; durum satiri en onemli dereceyi yazar', () => {
  const { props } = saved.oneOfEach.widget[0];
  const { texts } = draw('ios', props, { colorScheme: 'light', widgetFamily: 'systemSmall' });
  const [first, second] = props.rows;
  assert.deepEqual(texts, [
    { text: props.title, color: Colors.light.text },
    { text: props.subtitle, color: Colors.light.textSecondary },
    { text: props.status, color: Colors.light[props.severity] },
    ...[first, second].map(({ time, icon, temperature }) => ({
      text: `${time}  ${icon} ${temperature}`,
      color: Colors.light.text,
    })),
    { text: props.updated, color: Colors.light.textSecondary },
  ]);
});
