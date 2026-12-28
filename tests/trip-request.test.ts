import assert from 'node:assert/strict';
import { test } from 'node:test';

import { tripTimeRequest } from '../src/lib/departure.ts';
import { parseRecent } from '../src/lib/history.ts';
import { parseTripRequest, type TripRequest } from '../src/lib/trip.ts';

const NOW = new Date(2026, 11, 25, 9, 30);
const HOUR = 3_600_000;
const ORIGIN = { name: 'İzmir', latitude: 38.42, longitude: 27.14 };
const DESTINATION = { name: 'Ankara', latitude: 39.93, longitude: 32.86 };
const VALID: TripRequest = { origin: ORIGIN, destination: DESTINATION, via: [], departure: NOW.getTime() };

/** Gecerli istegin tek bir alani degistirilir; `undefined` alani siler. */
const withField = (field: string, value: unknown) => JSON.stringify({ ...VALID, [field]: value });

test('sonuc linki: kurala uymayan her alan hata firlatmadan reddedilir', () => {
  assert.ok(parseTripRequest(JSON.stringify(VALID)), 'temel istek gecerli olmali');

  const badPoints: [string, unknown][] = [
    ['yok', undefined],
    ['null', null],
    ['metin', 'Ankara'],
    ['dizi', []],
    ['enlem yok', { ...ORIGIN, latitude: undefined }],
    ['enlem 91', { ...ORIGIN, latitude: 91 }],
    ['enlem -91', { ...ORIGIN, latitude: -91 }],
    ['enlem metin', { ...ORIGIN, latitude: '38.42' }],
    ['enlem null', { ...ORIGIN, latitude: null }],
    ['boylam 181', { ...ORIGIN, longitude: 181 }],
    ['boylam -181', { ...ORIGIN, longitude: -181 }],
    ['boylam metin', { ...ORIGIN, longitude: '27.14' }],
    ['query sayi', { ...ORIGIN, query: 5 }],
    ['query null', { ...ORIGIN, query: null }],
  ];
  const badPlaces: [string, unknown][] = [
    ...badPoints,
    ['ad yok', { ...ORIGIN, name: undefined }],
    ['ad sayi', { ...ORIGIN, name: 5 }],
    ['ad null', { ...ORIGIN, name: null }],
  ];
  const badTimes: [string, unknown][] = [
    ['metin', 'abc'],
    ['sayi metni', String(NOW.getTime())],
    ['null', null],
    ['0', 0],
    ['negatif', -1],
    ['1e300', 1e300],
    ['2100 basi', Date.UTC(2100, 0, 1)],
  ];
  const cases: [string, unknown][] = [
    ['parametre yok', undefined],
    ['tekrarlanan parametre', [JSON.stringify(VALID), JSON.stringify(VALID)]],
    ['tek ogeli dizi', [JSON.stringify(VALID)]],
    ['nesne', VALID],
    ['bos metin', ''],
    ['bozuk JSON', JSON.stringify(VALID).slice(0, -1)],
    ['null', 'null'],
    ['[]', '[]'],
    ['sayi', '5'],
    ['metin', '"trip"'],
    ['sonsuz enlem', JSON.stringify(VALID).replace('38.42', '1e999')],
    ['sonsuz kalkis', JSON.stringify(VALID).replace(String(VALID.departure), '1e999')],
    ...badPlaces.map(([name, value]): [string, unknown] => [`origin: ${name}`, withField('origin', value)]),
    ...badPlaces.map(([name, value]): [string, unknown] => [`destination: ${name}`, withField('destination', value)]),
    ['via: yok', withField('via', undefined)],
    ['via: null', withField('via', null)],
    ['via: nesne', withField('via', {})],
    ...badPoints.map(([name, value]): [string, unknown] => [`via ogesi: ${name}`, withField('via', [ORIGIN, value])]),
    ['departure: yok', withField('departure', undefined)],
    ...badTimes.map(([name, value]): [string, unknown] => [`departure: ${name}`, withField('departure', value)]),
    ...badTimes.map(([name, value]): [string, unknown] => [`arrival: ${name}`, withField('arrival', value)]),
    ['avoid: metin', withField('avoid', 'tolls')],
    ['avoid: null', withField('avoid', null)],
    ['avoid: bilinmeyen', withField('avoid', ['tolls', 'x'])],
    ['avoid: toString', withField('avoid', ['toString'])],
    ['avoid: ic ice', withField('avoid', [['tolls']])],
  ];
  for (const [name, param] of cases) assert.equal(parseTripRequest(param), null, name);
});

test('sonuc linki: uygulamanin kurdugu her istek ayni yer, zaman ve tercihlerle okunur', () => {
  const now = tripTimeRequest({ timing: 'now' }, NOW);
  const later = new Date(NOW.getTime() + 5 * HOUR);
  // Eski kayitlarda `avoid` yoktu; form kaydi parseRecent'ten gecirip kullanir.
  const [recent] = parseRecent(JSON.stringify([{ origin: ORIGIN, destination: DESTINATION, via: [] }]));
  const point = { latitude: 40.7, longitude: 30.1 };
  const requests: Record<string, TripRequest> = {
    'aranan yerler, hemen': { ...VALID, avoid: [], ...now },
    'yalnizca koordinatli durak': { ...VALID, origin: { ...point, name: '40.7000, 30.1000' }, ...now },
    'bos adli yer': { ...VALID, origin: { ...point, name: '' }, ...now },
    'yalnizca adli durak': { ...VALID, destination: { ...DESTINATION, query: 'Bodrum, Muğla' }, ...now },
    'gecis noktalari': { ...VALID, via: [point, { ...point, query: 'Bolu' }, { ...DESTINATION, query: 'Konya' }], ...now },
    'kacinma tercihleri': { ...VALID, avoid: ['tolls', 'highways', 'ferries'], ...now },
    'son arama (eski kayit)': { ...recent, ...now },
    'avoid alani olmayan istek': { ...VALID, ...now },
    'secilen kalkis': { ...VALID, ...tripTimeRequest({ timing: 'depart', date: later }, NOW) },
    'en gec varis': { ...VALID, ...tripTimeRequest({ timing: 'arrive', date: later }, NOW) },
    'sinir koordinatlari': {
      ...VALID,
      origin: { name: 'a', latitude: 90, longitude: -180 },
      destination: { name: 'b', latitude: -90, longitude: 180 },
    },
  };
  for (const [name, request] of Object.entries(requests)) {
    assert.deepEqual(parseTripRequest(JSON.stringify(request)), request, name);
  }
  assert.equal(requests['en gec varis'].arrival, later.getTime());
});

test('sonuc linki: gecmis ya da tahmin disindaki zaman ve bilinmeyen ek alan gecerlidir', () => {
  for (const days of [-400, -1, 30]) {
    const departure = NOW.getTime() + days * 24 * HOUR;
    assert.equal(parseTripRequest(withField('departure', departure))?.departure, departure, `${days} gun`);
  }
  assert.ok(parseTripRequest(withField('departure', Date.UTC(2100, 0, 1) - 1)));
  assert.ok(parseTripRequest(withField('yeniAlan', { x: 1 })));
});
