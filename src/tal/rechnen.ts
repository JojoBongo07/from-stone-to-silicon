export const klemme = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
/** weicher Übergang von 0 bei a nach 1 bei b */
export const stufe = (a: number, b: number, x: number): number => {
  const t = klemme((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
