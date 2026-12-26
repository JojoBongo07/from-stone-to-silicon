import type { EpochId } from '../content/vocab.ts';

/** Vorschaubilder der Exponate, vorab aus den 3D-Modellen gerendert (npm run thumbs) */
const dateien = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });

export const bildVon = (id: string): string | undefined => dateien[`./${id}.webp`];

/** Standbilder der Schauplätze (npm run stills): stehen auf der Bühne, bis die 3D-Szene fertig ist */
const szenen = import.meta.glob<string>('./szenen/*.webp', { eager: true, query: '?url', import: 'default' });

export const standbildVon = (id: EpochId): string | undefined => szenen[`./szenen/${id}.webp`];
