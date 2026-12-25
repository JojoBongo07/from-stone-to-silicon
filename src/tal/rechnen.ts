import { klemme } from '../core/zahlen.ts';

/** weicher Übergang von 0 bei a nach 1 bei b */
export const stufe = (a: number, b: number, x: number): number => {
  const t = klemme((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export { klemme };
