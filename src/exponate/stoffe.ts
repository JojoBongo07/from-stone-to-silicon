import type * as THREE from 'three';
import { GRAD } from '../three/kit.ts';
import { stoff } from '../three/stoff.ts';

/** Werkstoffe, die in vielen Vitrinen vorkommen */
export const holz = (f = '#8c6a45', f2 = '#553c25'): THREE.Material =>
  stoff('holz', { farbe: f, farbe2: f2 });
export const messing = (): THREE.Material =>
  stoff('metall', { farbe: '#d2a75a', farbe2: '#94703a', p: [0.1, 0, 0, 0], rau: 0.32, metall: 0.72 });
export const kupfer = (): THREE.Material =>
  stoff('metall', { farbe: '#c97b4a', farbe2: '#8a4a2a', p: [0.12, 0, 0, 0], rau: 0.36, metall: 0.72 });
export const stahl = (): THREE.Material =>
  stoff('metall', { farbe: '#aeb2b4', farbe2: '#7c8083', p: [0.1, 0, 0, 0], rau: 0.32, metall: 0.72 });
export const guss = (f = '#4b4f53'): THREE.Material => stoff('guss', { farbe: f, rau: 0.5 });
export const lack = (f: string, rau = 0.42): THREE.Material =>
  stoff('glatt', { farbe: f, rau, metall: 0.15 });
export const klar = (f = '#d6e6e2', d = 0.24): THREE.Material =>
  stoff('glas', { farbe: f, deckkraft: d, doppelseitig: true });
export const matt = (f: string, rau = 0.8): THREE.Material => stoff('glatt', { farbe: f, rau });
/** Magnetpole: Nord rot, Süd grün, wie im Schulmodell */
export const nord = (): THREE.Material => lack('#a83a2a');
export const sued = (): THREE.Material => lack('#3f7a5c');
/** Isolierte Spulenwicklung */
export const seide = (f = '#3f6b52', f2 = '#2a4a38'): THREE.Material =>
  stoff('gewebe', { farbe: f, farbe2: f2, skala: 6 });
/** Offen zum Betrachter hin: Winkelbereich für dreh() mit einer Lücke um die z-Achse */
export const offen = (weit: number): { von: number; bis: number } => ({
  von: Math.PI / 2 + (weit / 2) * GRAD,
  bis: Math.PI * 2.5 - (weit / 2) * GRAD,
});
/** Hintere Hälfte eines Drehkörpers: Schnitt genau in der xy-Ebene */
export const HALB = { von: Math.PI, bis: Math.PI * 2 };
export const alu = (): THREE.Material => stoff('glatt', { farbe: '#c2c7ca', rau: 0.3, metall: 0.65 });
export const schwarz = (): THREE.Material => stoff('glatt', { farbe: '#1b1a1a', rau: 0.3 });
