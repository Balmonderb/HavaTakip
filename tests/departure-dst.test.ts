process.env.TZ = 'Europe/Berlin';

// node --test her dosyayi ayri bir surecte calistirir: bu saat dilimi diger testlere sizmaz.
// Modul saat dilimi ayarlandiktan sonra yuklenir.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { effectivePlan, nextQuarter, planLimits } = await import('../src/lib/departure.ts');

const DAYS = 3;
const at = (year: number, month: number, day: number, hours: number, minutes = 0) =>
  new Date(year, month - 1, day, hours, minutes);
const local = (date: Date) => [date.getDate(), date.getHours(), date.getMinutes()];

test('saat dilimi Europe/Berlin (yaz saati 28 Mart 2027, kis saati 31 Ekim 2027)', () => {
  assert.equal(at(2027, 3, 28, 12).getTimezoneOffset(), -120);
  assert.equal(at(2027, 3, 27, 12).getTimezoneOffset(), -60);
  assert.equal(at(2027, 11, 1, 12).getTimezoneOffset(), -60);
});

test('ileri alma: en gec saat yerel saatte ayni kalir, en erken saat olmayan saati atlar', () => {
  const now = at(2027, 3, 27, 10, 7);
  const { min, max } = planLimits(DAYS, now);
  assert.deepEqual(local(min), [27, 10, 15]);
  // Iki gun sonra 10:00 (yerel); arada bir saat eksik oldugu icin 47 saat.
  assert.deepEqual(local(max), [29, 10, 0]);
  assert.equal(max.getTime() - at(2027, 3, 27, 10).getTime(), 47 * 3_600_000);

  // 01:50 + 1 dk = 01:51 -> ceyrek 02:00 yok, saat 03:00'e atlar.
  assert.deepEqual(local(nextQuarter(at(2027, 3, 28, 1, 50))), [28, 3, 0]);
});

test('geri alma: en gec saat yerel saatte ayni kalir, gecerli plan dogru sinira cekilir', () => {
  const now = at(2027, 10, 30, 10, 7);
  const { min, max } = planLimits(DAYS, now);
  assert.deepEqual(local(max), [1, 10, 0]);
  assert.equal(max.getMonth(), 10);
  // Arada bir saat fazla oldugu icin 49 saat.
  assert.equal(max.getTime() - at(2027, 10, 30, 10).getTime(), 49 * 3_600_000);

  const later = effectivePlan({ mode: 'depart', date: at(2027, 11, 1, 12) }, DAYS, now);
  assert.equal(later.date.getTime(), max.getTime());
  assert.ok(later.atMax);

  const earlier = effectivePlan({ mode: 'arrive', date: at(2027, 10, 30, 9) }, DAYS, now);
  assert.equal(earlier.date.getTime(), min.getTime());
  assert.ok(earlier.atMin);

  // Degisim gecesinden sonra secilen saat oldugu gibi kalir; gun sayisi takvimle sayilir.
  const inside = at(2027, 10, 31, 22, 30);
  const kept = effectivePlan({ mode: 'depart', date: inside }, DAYS, now);
  assert.equal(kept.date.getTime(), inside.getTime());
  assert.equal(kept.day, 1);
  assert.ok(!kept.atMin && !kept.atMax);
});
