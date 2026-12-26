/** Die Aufnahme von Anna Bertha Röntgens Hand: Knochen dunkel, Fleisch als Schatten, der Ring am Finger */
export function roentgenhand(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  fleisch = 0.42,
  knochenDichte = 0.82,
): void {
  const v = c.createRadialGradient(w * 0.5, h * 0.5, w * 0.1, w * 0.5, h * 0.5, w * 0.95);
  v.addColorStop(0, '#d9dccb');
  v.addColorStop(1, '#7e8478');
  c.fillStyle = v;
  c.fillRect(0, 0, w, h);
  const finger: [number, number, number, number, number][] = [
    [0.24, 0.6, -0.62, 0.3, 0.05],
    [0.36, 0.42, -0.2, 0.36, 0.047],
    [0.49, 0.39, -0.02, 0.4, 0.049],
    [0.61, 0.42, 0.13, 0.36, 0.046],
    [0.72, 0.49, 0.3, 0.28, 0.04],
  ];
  c.lineCap = 'round';
  // Weichteile
  c.strokeStyle = `rgba(66,70,62,${fleisch})`;
  c.fillStyle = `rgba(66,70,62,${fleisch})`;
  c.beginPath();
  c.ellipse(w * 0.5, h * 0.62, w * 0.23, h * 0.2, 0, 0, 7);
  c.fill();
  for (const [x, y, a, l, d] of finger) {
    c.lineWidth = w * d * 2.3;
    c.beginPath();
    c.moveTo(w * x, h * (y + 0.06));
    c.lineTo(w * x + Math.sin(a) * h * l * 0.86, h * y - Math.cos(a) * h * l * 0.86);
    c.stroke();
  }
  c.fillRect(w * 0.36, h * 0.76, w * 0.28, h * 0.24);
  // Knochen: Glieder und Mittelhand
  const knochen = (x0: number, y0: number, x1: number, y1: number, d: number): void => {
    c.strokeStyle = `rgba(28,30,26,${knochenDichte})`;
    c.lineWidth = d;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
    c.fillStyle = `rgba(28,30,26,${knochenDichte * 0.73})`;
    for (const [x, y] of [
      [x0, y0],
      [x1, y1],
    ] as const) {
      c.beginPath();
      c.arc(x, y, d * 0.74, 0, 7);
      c.fill();
    }
  };
  finger.forEach(([x, y, a, l, d], i) => {
    const X = (t: number): number => w * x + Math.sin(a) * h * l * t,
      Y = (t: number): number => h * y - Math.cos(a) * h * l * t;
    const teile =
      i === 0
        ? [
            [0.04, 0.42],
            [0.5, 0.78],
          ]
        : [
            [0.02, 0.4],
            [0.46, 0.68],
            [0.73, 0.88],
          ];
    for (const [p, q] of teile) knochen(X(p!), Y(p!), X(q!), Y(q!), w * d * 0.78);
    knochen(
      w * (0.5 + (x - 0.5) * 0.5),
      h * 0.74,
      w * x - Math.sin(a) * h * 0.03,
      h * (y + 0.035),
      w * d * 0.8,
    );
    if (i === 3) {
      c.fillStyle = '#100f0c';
      c.beginPath();
      c.ellipse(X(0.24), Y(0.24), w * 0.052, h * 0.02, a, 0, 7);
      c.fill();
    }
  });
  c.fillStyle = `rgba(28,30,26,${knochenDichte * 0.8})`;
  for (const [x, y] of [
    [0.4, 0.77],
    [0.47, 0.76],
    [0.54, 0.76],
    [0.6, 0.78],
    [0.43, 0.81],
    [0.5, 0.81],
    [0.57, 0.82],
  ] as const) {
    c.beginPath();
    c.ellipse(w * x, h * y, w * 0.036, h * 0.022, 0.4, 0, 7);
    c.fill();
  }
  knochen(w * 0.44, h * 0.87, w * 0.43, h * 1.0, w * 0.06);
  knochen(w * 0.57, h * 0.87, w * 0.58, h * 1.0, w * 0.045);
}
