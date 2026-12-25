/** Vorschaubilder der Exponate, vorab aus den 3D-Modellen gerendert (npm run thumbs) */
const dateien = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });

export const bildVon = (id: string): string | undefined => dateien[`./${id}.webp`];
