import { geoEqualEarth, geoGraticule10, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import type { Topology } from 'topojson-specification';

/** Flächentreue Weltkarte (Equal Earth): Afrika und Südamerika erscheinen in wahrer Größe. */
export const KARTE_B = 1000;
export const KARTE_H = 487;

const proj = geoEqualEarth()
  .rotate([-11, 0])
  .fitExtent(
    [
      [4, 4],
      [KARTE_B - 4, KARTE_H - 4],
    ],
    { type: 'Sphere' },
  );

export const punkt = (lon: number, lat: number): [number, number] => proj([lon, lat]) ?? [0, 0];

export interface Kartenpfade {
  land: string;
  rand: string;
  netz: string;
}
let pfade: Promise<Kartenpfade> | undefined;

/** Nur die Landflächen, für andere Projektionen */
export const ladeLand = (): Promise<GeoPermissibleObjects> =>
  import('world-atlas/land-110m.json').then((m) => {
    const topo = (m.default ?? m) as unknown as Topology;
    return feature(topo, topo.objects.land!) as GeoPermissibleObjects;
  });

export function ladeKarte(): Promise<Kartenpfade> {
  pfade ??= import('world-atlas/land-110m.json').then((m) => {
    const topo = (m.default ?? m) as unknown as Topology;
    const p = geoPath(proj).digits(1);
    const land = topo.objects.land!;
    void mesh;
    return {
      land: p(feature(topo, land) as GeoPermissibleObjects) ?? '',
      rand: p({ type: 'Sphere' }) ?? '',
      netz: p(geoGraticule10()) ?? '',
    };
  });
  pfade.catch(() => (pfade = undefined));
  return pfade;
}

/** Großkreisbogen zwischen zwei Orten als SVG-Pfad */
export const bogen = (a: [number, number], b: [number, number]): string =>
  geoPath(proj).digits(1)({ type: 'LineString', coordinates: [a, b] }) ?? '';
