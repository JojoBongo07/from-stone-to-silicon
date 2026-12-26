/** Seitenansichten der drei Fluggeräte. Alle fliegen nach links; (x, y) ist der Punkt am Boden darunter. */
type C = CanvasRenderingContext2D;
const linie = (c: C, p: readonly number[], dick = 1.5): void => {
  c.lineWidth = dick;
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i]!, p[i + 1]!);
  c.stroke();
};
const kreis = (c: C, x: number, y: number, r: number): void => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
/** Gewölbte Tragfläche im Schnitt, Vorderkante links */
function trage(c: C, x: number, y: number, tiefe: number, bogen: number): void {
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + tiefe * 0.4, y - bogen * 2.4, x + tiefe, y);
  c.quadraticCurveTo(x + tiefe * 0.4, y - bogen * 1.5, x, y);
  c.fill();
  c.lineWidth = 1.2;
  c.stroke();
}

export function silhouette(
  c: C,
  id: 'gleiter' | 'flyer' | 'jet',
  x: number,
  y: number,
  m: number,
  neigung: number,
  hell: string,
  leise: string,
): void {
  c.save();
  c.translate(x, y);
  c.scale(m, m);
  c.rotate(neigung);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.fillStyle = c.strokeStyle = hell;
  if (id === 'gleiter') {
    // Mensch steht zwischen den Holmen, die Füße reichen zum Boden
    linie(c, [0, -34, 3, -17, -3, 0], 4);
    linie(c, [0, -34, -3, -18, 5, -1], 4);
    linie(c, [1, -54, 0, -34], 6.5);
    linie(c, [1, -51, -11, -45, -14, -56], 3);
    kreis(c, -1, -62, 4.6);
    trage(c, -26, -56, 58, 5);
    c.strokeStyle = leise;
    linie(c, [0, -84, -24, -57], 1);
    linie(c, [0, -84, 30, -57], 1);
    linie(c, [0, -84, 0, -56], 1.6);
    linie(c, [30, -57, 74, -52], 1.8);
    c.strokeStyle = hell;
    trage(c, 56, -53, 26, 1.6);
    c.beginPath();
    c.moveTo(58, -53);
    c.quadraticCurveTo(66, -72, 84, -72);
    c.lineTo(80, -52);
    c.fill();
  } else if (id === 'flyer') {
    linie(c, [-58, -3, -40, 0, 34, 0], 2.6);
    trage(c, -20, -12, 46, 3);
    trage(c, -20, -56, 46, 3);
    c.strokeStyle = leise;
    for (const q of [-18, 10]) linie(c, [q, -14, q, -57], 1.8);
    linie(c, [-18, -14, 10, -57], 0.9);
    linie(c, [10, -14, -18, -57], 0.9);
    linie(c, [-58, -3, -20, -12], 1.6);
    linie(c, [-70, -28, -18, -56], 1.2);
    linie(c, [-70, -22, -18, -14], 1.2);
    linie(c, [26, -56, 78, -44], 1.2);
    linie(c, [26, -13, 78, -20], 1.2);
    c.strokeStyle = hell;
    trage(c, -80, -22, 20, 1.2);
    trage(c, -80, -31, 20, 1.2);
    linie(c, [78, -52, 78, -12, 92, -12, 92, -52, 78, -52], 2.4);
    // Pilot liegt auf der unteren Fläche, dahinter Motor und Schrauben
    linie(c, [-13, -20, 14, -19], 6);
    kreis(c, -17, -21, 4);
    linie(c, [30, -62, 30, -14], 2.6);
  } else {
    c.beginPath();
    c.moveTo(-112, -20);
    c.bezierCurveTo(-108, -33, -92, -34, -80, -34);
    c.lineTo(72, -34);
    c.lineTo(112, -38);
    c.bezierCurveTo(100, -22, 78, -14, 50, -13);
    c.lineTo(-86, -13);
    c.bezierCurveTo(-102, -13, -112, -16, -112, -20);
    c.fill();
    c.beginPath();
    c.moveTo(74, -33);
    c.lineTo(98, -68);
    c.lineTo(114, -68);
    c.lineTo(106, -35);
    c.fill();
    c.fillStyle = leise;
    c.beginPath();
    c.moveTo(-26, -17);
    c.lineTo(34, -8);
    c.lineTo(52, -9);
    c.lineTo(22, -18);
    c.fill();
    c.beginPath();
    c.roundRect(-30, -12, 32, 11, 5);
    c.fill();
    c.fillStyle = '#161a1e';
    for (let i = 0; i < 17; i++) c.fillRect(-72 + i * 8, -28, 3.4, 4);
  }
  c.restore();
}
