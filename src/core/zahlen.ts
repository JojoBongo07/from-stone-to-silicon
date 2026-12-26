/** Begrenzt x auf den Bereich von a bis b */
export const klemme = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
/** Sanfter Übergang von 0 nach 1 */
export const weich = (x: number): number => {
  const t = klemme(x);
  return t * t * (3 - 2 * t);
};
