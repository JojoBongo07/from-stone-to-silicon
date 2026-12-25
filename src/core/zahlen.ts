/** Begrenzt x auf den Bereich von a bis b */
export const klemme = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
