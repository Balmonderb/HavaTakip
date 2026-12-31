/**
 * Silinen bir yolculuk widget'a geri donmemeli. Kurali `use-widget-trip` uygular (davranisi kendi
 * testinde); burada, ekranlarin onu atlamadigi ve silme sayisini dogru anda aldigi denetlenir.
 * Hicbir ekranin kurali atlamadigi cizerek gorulemez, bu yuzden kod soz dizimi agacindan okunur.
 * Tahmin ekraninin davranisi `result-screen.test.ts`te sinanir.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import ts from 'typescript';

const SRC = new URL('../src/', import.meta.url);

/** Koddaki cagrilar, dosya icindeki sirasiyla. */
const calls = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .map((name) => name.replaceAll('\\', '/'))
  .filter((path) => /\.tsx?$/.test(path))
  .flatMap((path) => {
    const kind = path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const tree = ts.createSourceFile(path, readFileSync(new URL(path, SRC), 'utf8'), ts.ScriptTarget.Latest, true, kind);
    const found: { path: string; name: string; call: ts.CallExpression }[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) found.push({ path, name: node.expression.getText().split('.').at(-1)!, call: node });
      ts.forEachChild(node, visit);
    };
    visit(tree);
    return found;
  });
const callers = (...names: string[]) =>
  [...new Set(calls.filter(({ name }) => names.includes(name)).map(({ path }) => path))].sort();

test('widget a yazan ve bosaltan fonksiyonlari yalnizca use-widget-trip cagirir', () => {
  assert.deepEqual(callers('updateTripWidget', 'clearTripWidget'), ['hooks/use-widget-trip.ts']);
  assert.deepEqual(callers('updateTimeline', 'updateSnapshot'), ['widgets/update.ts']);
});

test('tahmin ekrani silme sayisini planlamadan once alir, widget a yazarken yeniden almaz', () => {
  assert.deepEqual(callers('showTripOnWidget'), ['app/result.tsx']);
  const inResult = (name: string) =>
    calls.filter((item) => item.path === 'app/result.tsx' && item.name === name).map(({ call }) => call);
  const [read, ...otherReads] = inResult('widgetClears');
  const [plan, ...otherPlans] = inResult('planTrip');
  assert.ok(read && plan);
  assert.deepEqual([otherReads.length, otherPlans.length], [0, 0]);

  const functionOf = (node: ts.Node) => ts.findAncestor(node, ts.isFunctionLike);
  assert.equal(functionOf(read), functionOf(plan), 'ikisi ayni fonksiyonda olmali');
  assert.ok(read.getStart() < plan.getStart(), 'once silme sayisi alinmali');
});
