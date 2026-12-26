import {
  geoEqualEarth,
  geoGraticule10,
  geoPath,
  type GeoContext,
  type GeoPermissibleObjects,
  type GeoProjection,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology } from 'topojson-specification';

/** Flächentreue Weltkarte (Equal Earth): Afrika und Südamerika erscheinen in wahrer Größe. */
export const KARTE_B = 1000;
export const KARTE_H = 487;

/** Mittelmeridian der gewöhnlichen Karte. Der Rand liegt dann in der Beringstraße und trennt kein Land. */
export const MITTE = 11;
/** Für Wege über den Pazifik: Der Rand liegt mitten im Atlantik. */
export const PAZIFIK = 150;

export const projektion = (mitte = MITTE): GeoProjection =>
  geoEqualEarth()
    .rotate([-mitte, 0])
    .fitExtent(
      [
        [4, 4],
        [KARTE_B - 4, KARTE_H - 4],
      ],
      { type: 'Sphere' },
    );

const fest = new Map([MITTE, PAZIFIK].map((m) => [m, projektion(m)]));
const proj = (mitte: number): GeoProjection => fest.get(mitte) ?? projektion(mitte);

export const punkt = (lon: number, lat: number, mitte = MITTE): [number, number] =>
  proj(mitte)([lon, lat]) ?? [0, 0];

/** Zerreißt der Kartenrand einen Weg, der über den Pazifik nah beieinanderliegt, rückt der Pazifik in die Mitte. */
export function mitteFuer(orte: readonly { lon: number; lat: number }[]): number {
  const weite = (m: number): number => {
    const x = orte.map((o) => punkt(o.lon, o.lat, m)[0]);
    return Math.max(...x) - Math.min(...x);
  };
  return orte.length > 1 && weite(PAZIFIK) < weite(MITTE) * 0.4 ? PAZIFIK : MITTE;
}

export interface Kartenpfade {
  land: string;
  rand: string;
  netz: string;
}

let land: Promise<GeoPermissibleObjects> | undefined;
/** Die Landflächen in Länge und Breite */
export function ladeLand(): Promise<GeoPermissibleObjects> {
  land ??= import('world-atlas/land-110m.json').then((m) => {
    const topo = (m.default ?? m) as unknown as Topology;
    return feature(topo, topo.objects.land!) as GeoPermissibleObjects;
  });
  land.catch(() => (land = undefined));
  return land;
}

const pfade = new Map<number, Promise<Kartenpfade>>();
export function ladeKarte(mitte = MITTE): Promise<Kartenpfade> {
  let l = pfade.get(mitte);
  if (!l) {
    l = ladeLand().then((g) => {
      const p = geoPath(proj(mitte)).digits(1);
      return { land: p(g) ?? '', rand: p({ type: 'Sphere' }) ?? '', netz: p(geoGraticule10()) ?? '' };
    });
    pfade.set(mitte, l);
    l.catch(() => pfade.delete(mitte));
  }
  return l;
}

/** Dieselben Umrisse für ein Canvas, bei jedem Mittelmeridian */
export function kartenpfade(g: GeoPermissibleObjects, mitte: number): Record<keyof Kartenpfade, Path2D> {
  const p = projektion(mitte),
    zieh = (o: GeoPermissibleObjects): Path2D => {
      const q = new Path2D();
      geoPath(p, q as unknown as GeoContext)(o);
      return q;
    };
  return { land: zieh(g), rand: zieh({ type: 'Sphere' }), netz: zieh(geoGraticule10()) };
}

/** Großkreisbogen zwischen zwei Orten als SVG-Pfad */
export const bogen = (a: [number, number], b: [number, number], mitte = MITTE): string =>
  geoPath(proj(mitte)).digits(1)({ type: 'LineString', coordinates: [a, b] }) ?? '';
