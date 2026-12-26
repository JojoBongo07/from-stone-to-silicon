/** Schiebt überlappende Ortsmarken auseinander; die Linie führt zum wahren Ort zurück. */
export function entzerrt(
  l: { n: number; p: [number, number] }[],
  abstand = 24,
): { n: number; p: [number, number]; z: [number, number] }[] {
  const r = l.map((o) => ({ ...o, z: [...o.p] as [number, number] }));
  for (let k = 0; k < 60; k++) {
    let ruhe = true;
    for (let i = 0; i < r.length; i++)
      for (let j = i + 1; j < r.length; j++) {
        const a = r[i]!.z,
          b = r[j]!.z;
        let dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const d = Math.hypot(dx, dy);
        if (d >= abstand) continue;
        ruhe = false;
        if (d < 0.01) dx = 1;
        const m = (abstand - d) / 2 / (d || 1);
        a[0] -= dx * m;
        a[1] -= dy * m;
        b[0] += dx * m;
        b[1] += dy * m;
      }
    if (ruhe) break;
  }
  return r;
}
