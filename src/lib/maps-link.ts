import type { LatLon } from './geo.ts';
import { request, UserError } from './http.ts';
import type { Avoid } from './routing.ts';

/** Paylasilan linkteki bir durak: koordinat, adres metni ya da ikisi birden. */
export type LinkStop = { name?: string; location?: LatLon };
export type SharedRoute = {
  /** Link "konumum"dan basliyorsa bos olur. */
  origin?: LinkStop;
  destination: LinkStop;
  /** Ara duraklar ve surukleyerek eklenen gecis noktalari, yol sirasiyla. */
  via: LinkStop[];
  driving: boolean;
  avoid: Avoid[];
};

const SHORT_HOSTS = ['maps.app.goo.gl', 'goo.gl', 'maps.apple'];
const CURRENT_LOCATION = /^(my location|your location|current location|konumunuz|konumum|mevcut konum)$/i;

function isMapsHost(host: string): boolean {
  return (
    SHORT_HOSTS.includes(host) ||
    host === 'maps.apple.com' ||
    /^((www|maps|consent)\.)?google\.(com|[a-z]{2})(\.[a-z]{2})?$/.test(host)
  );
}

function toMapsUrl(text: string): URL | undefined {
  try {
    const url = new URL(text);
    // goo.gl genel bir kisaltici; yalnizca Haritalar linkleri acilir.
    if (url.hostname === 'goo.gl' && !url.pathname.startsWith('/maps/')) return undefined;
    return url.protocol === 'https:' && isMapsHost(url.hostname) ? url : undefined;
  } catch {
    return undefined;
  }
}

/** Paylasilan metnin icindeki ilk harita linkini bulur. */
export function findMapsUrl(text: string): string | undefined {
  for (const match of text.match(/https?:\/\/[^\s<>"']+/g) ?? []) {
    const url = toMapsUrl(match.replace(/^http:/, 'https:'));
    if (url) return url.href;
  }
  return undefined;
}

function parseLatLon(text: string): LatLon | undefined {
  const match = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return undefined;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : undefined;
}

function toStop(text: string | null | undefined): LinkStop | undefined {
  const value = text?.trim();
  if (!value || CURRENT_LOCATION.test(value)) return undefined;
  const location = parseLatLon(value);
  return location ? { location } : { name: value };
}

type DataNode = { id: string; type: string; value: string; children: DataNode[] };

/** Google'in `!4m2!1d..` bicimini agaca cevirir; `m` kendinden sonraki N ogeyi kapsar. */
function parseData(data: string): DataNode[] {
  const tokens = data
    .split('!')
    .map((token) => token.match(/^(\d+)([a-z])(.*)$/))
    .filter((match) => match !== null);
  let index = 0;
  const read = (end: number): DataNode[] => {
    const nodes: DataNode[] = [];
    while (index < Math.min(end, tokens.length)) {
      const [, id, type, value] = tokens[index++];
      const children = type === 'm' ? read(index + Number(value)) : [];
      nodes.push({ id, type, value, children });
    }
    return nodes;
  };
  return read(tokens.length);
}

const find = (nodes: DataNode[], id: string, type: string) =>
  nodes.find((node) => node.id === id && node.type === type);

function nodeLocation(node: DataNode | undefined): LatLon | undefined {
  const lon = node && find(node.children, '1', 'd');
  const lat = node && find(node.children, '2', 'd');
  return lat && lon ? parseLatLon(`${lat.value},${lon.value}`) : undefined;
}

const AVOID_WORDS: Record<string, Avoid> = {
  toll: 'tolls',
  tolls: 'tolls',
  highway: 'highways',
  highways: 'highways',
  ferry: 'ferries',
  ferries: 'ferries',
};

/** `avoid=tolls,highways` (Google ve Apple) ve eski `dirflg=dht` bicimi. */
function queryAvoid(query: URLSearchParams): Avoid[] {
  const words = (query.get('avoid') ?? '').split(/[,|]/).map((word) => AVOID_WORDS[word.trim()]);
  const flags = query.get('dirflg') ?? '';
  const letters = [flags.includes('t') && 'tolls', flags.includes('h') && 'highways'];
  return [...new Set([...words, ...letters].filter((avoid): avoid is Avoid => Boolean(avoid)))];
}

function buildRoute(
  stops: (LinkStop | undefined)[],
  driving: boolean,
  avoid: Avoid[] = []
): SharedRoute | undefined {
  const destination = stops[stops.length - 1];
  if (stops.length < 2 || !destination) return undefined;
  return {
    origin: stops[0],
    destination,
    via: stops.slice(1, -1).filter((stop) => stop !== undefined),
    driving,
    avoid,
  };
}

function parseDirPath(url: URL): SharedRoute | undefined {
  const parts = url.pathname.split('/').slice(3);
  const end = parts.findIndex((part) => part.startsWith('@') || part.startsWith('data='));
  const names = (end === -1 ? parts : parts.slice(0, end)).map((part) =>
    decodeURIComponent(part.replace(/\+/g, ' '))
  );
  // Sondaki "/" bos bir parca birakir; bastaki bosluk ise "konumum" demektir.
  while (names.length > 1 && names[names.length - 1] === '') names.pop();

  const raw = parts.find((part) => part.startsWith('data='))?.slice(5);
  const outer = find(parseData(decodeURIComponent(raw ?? '')), '4', 'm');
  const directions = outer && find(outer.children, '4', 'm');
  const nodes = directions?.children.filter((n) => n.id === '1' && n.type === 'm') ?? [];
  const mode = directions && find(directions.children, '3', 'e')?.value;
  // Belgelenmemis bicim: secenek blogunda 1b otoyol, 2b ucretli yol, 3b feribot.
  const options = directions ? find(directions.children, '2', 'm')?.children ?? [] : [];
  const flag = (id: string) => options.some((node) => node.id === id && node.type === 'b' && node.value === '1');
  const avoid = (['highways', 'tolls', 'ferries'] as const).filter((_, i) => flag(String(i + 1)));

  const stops: (LinkStop | undefined)[] = [];
  names.forEach((name, i) => {
    const stop = toStop(name);
    // Dugum sayisi duraklarla uyusmuyorsa koordinatlari yanlis duraga baglamayalim.
    const node = nodes.length === names.length ? nodes[i] : undefined;
    const location = stop?.location ?? nodeLocation(node && find(node.children, '2', 'm'));
    stops.push(location ? { ...stop, location } : stop);
    if (i === names.length - 1) return;
    for (const via of node?.children.filter((n) => n.id === '3' && n.type === 'm') ?? []) {
      const point = nodeLocation(find(via.children, '1', 'm'));
      if (point) stops.push({ location: point });
    }
  });
  return buildRoute(stops, mode === undefined || mode === '0', avoid);
}

/**
 * Tam (kisaltilmamis) Google/Apple Haritalar yol tarifi linkini cozer. Apple'in guncel bicimi
 * `maps.apple.com/directions?source=&waypoint=&waypoint=&destination=&mode=&avoid=` seklindedir.
 */
export function parseDirectionsUrl(href: string): SharedRoute | undefined {
  const url = toMapsUrl(href);
  if (!url) return undefined;
  const query = url.searchParams;

  try {
    // AB'de Google once cerez onayi sayfasina yonlendirebilir.
    if (url.hostname.startsWith('consent.')) {
      return parseDirectionsUrl(query.get('continue') ?? '');
    }
    const destination = query.get('destination') ?? query.get('daddr');
    if (destination) {
      const origin = query.get('origin') ?? query.get('saddr') ?? query.get('source');
      // Google `waypoints=a|b`, Apple her durak icin ayri `waypoint=` kullanir.
      const waypoints = [...(query.get('waypoints')?.split('|') ?? []), ...query.getAll('waypoint')];
      const flags = query.get('dirflg') ?? '';
      const mode = query.get('travelmode') ?? query.get('mode') ?? (/[wrb]/.test(flags) ? flags : 'd');
      const stops = [origin, ...waypoints, ...destination.split(/\s+to:/)];
      return buildRoute(
        stops.map((stop) => toStop(stop?.replace(/^via:/, ''))),
        mode.startsWith('d'),
        queryAvoid(query)
      );
    }
    return url.pathname.startsWith('/maps/dir/') ? parseDirPath(url) : undefined;
  } catch {
    return undefined; // bozuk % kodlamasi
  }
}

/** Paylasilan metinden rotayi cikarir; gerekirse kisa linki acar. */
export async function readSharedRoute(text: string): Promise<SharedRoute> {
  const href = findMapsUrl(text);
  if (!href) throw new UserError('noMapsLink');

  let route = parseDirectionsUrl(href);
  if (!route && SHORT_HOSTS.includes(new URL(href).hostname)) {
    const response = await request(href);
    route = parseDirectionsUrl(response.url);
    if (!route) {
      // Bazi istemcilerde yonlendirme HTTP ile degil sayfa icindeki linkle yapilir. Sayfada
      // yalnizca baslangic ve varisi iceren linkler de olabilir; en cok duragi olan secilir.
      const page = (await response.text()).replace(/&amp;/g, '&').replace(/\\u0026|\\x26/g, '&');
      for (const link of page.match(/https:\/\/[^\s<>"'\\]+/g) ?? []) {
        const candidate = parseDirectionsUrl(link);
        if (candidate && (!route || candidate.via.length > route.via.length)) route = candidate;
      }
    }
  }
  if (!route) throw new UserError('notDirections');
  return route;
}
