/** Flaschenzug mit n tragenden Seilsträngen. Kräfte in Newton, Wege in Metern. */
export const G = 9.81;
/** Anteil der Zugkraft, der eine Rolle passiert (Holzrolle auf geschmierter Achse) */
export const ROLLE = 0.94;
/** Mehr zieht ein Mensch von etwa 70 kg nicht nach unten, ohne selbst abzuheben */
export const MENSCH = 500;
export const HOEHE = 1.2;

/**
 * Kraft am freien Seilende. Ohne Reibung teilt sich die Last gleich auf. Mit Reibung wird die
 * Spannung hinter jeder Rolle kleiner: F·(e + e² + … + eⁿ) = m·g.
 */
export function zugkraft(masse: number, n: number, reibung: boolean): number {
  const last = masse * G;
  if (!reibung) return last / n;
  let summe = 0;
  for (let i = 1; i <= n; i++) summe += ROLLE ** i;
  return last / summe;
}
export const seilweg = (n: number, hub: number): number => n * hub;
export const hubAus = (n: number, weg: number): number => weg / n;
/** Anteil der aufgewendeten Arbeit, der in der Last ankommt */
export const wirkungsgrad = (masse: number, n: number, reibung: boolean): number =>
  (masse * G) / (n * zugkraft(masse, n, reibung));
