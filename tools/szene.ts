/**
 * Entwicklungswerkzeug: rendert einen Schauplatz der Reise aus mehreren Blickwinkeln nebeneinander.
 * /tools/szene.html?id=saat&b=900&h=620&v=<azimut,hoehe,abstand,x,y,z>;<…>  – Lagen in Metern der Szene;
 * ein leerer Blick ist die Kamera der Reise. „@12“ hinter einem Blick lässt vorher 12 Sekunden vergehen.
 * Mit &still entsteht in bester Qualität ein halb so großes WebP in `window.still` (npm run stills).
 */
import { epochen, ladeKern } from '../src/content/data.ts';
import { useFeldbuch } from '../src/core/feldbuch.ts';
import { Welt } from '../src/reise/welt.ts';
import { Buehne } from '../src/three/buehne.ts';

interface Innen {
  jetzt: { mass: number; punkte: Record<string, [number, number, number]> } | null;
  lauf: unknown;
  soll: {
    azimut: number;
    hoehe: number;
    abstand: number;
    ziel: { set(x: number, y: number, z: number): void };
  };
}
const p = new URLSearchParams(location.search),
  B = Number(p.get('b') ?? 900),
  H = Number(p.get('h') ?? 620);
const canvas = document.createElement('canvas');
canvas.style.width = `${B}px`;
canvas.style.height = `${H}px`;
document.body.append(canvas);
if (p.has('still'))
  useFeldbuch.setState((s) => ({ einstellungen: { ...s.einstellungen, qualitaet: 'hoch' } }));
const buehne = Buehne.erstelle(canvas)!;
await ladeKern('de');
const w = new Welt(buehne.umfeld),
  innen = w as unknown as Innen;
buehne.setze(w);
w.gehe(
  Math.max(
    0,
    epochen().findIndex((e) => e.id === p.get('id')),
  ),
);
let t = 1;
const lauf = (n: number): void => {
  for (let i = 0; i < n; i++) w.takt(0.05, (t += 0.05));
};
for (let i = 0; i < 400 && (innen.lauf || !innen.jetzt); i++) {
  lauf(1);
  await new Promise((r) => setTimeout(r, 25));
}
const reise = {
  ...innen.soll,
  ziel: (innen.soll.ziel as unknown as { toArray(): [number, number, number] }).toArray(),
};
for (const wahl of (p.get('v') ?? '').split(';')) {
  const [v, vor] = wahl.split('@');
  if (vor) lauf(Math.round(Number(vor) * 20));
  if (!v) {
    Object.assign(innen.soll, { azimut: reise.azimut, hoehe: reise.hoehe, abstand: reise.abstand });
    innen.soll.ziel.set(...reise.ziel);
  } else {
    const [a = 0, h = 0.3, ab = 24, x = 0, y = 0, z = 0] = v.split(',').map(Number),
      m = innen.jetzt!.mass;
    innen.soll.azimut = a;
    innen.soll.hoehe = h;
    innen.soll.abstand = ab;
    innen.soll.ziel.set(x * m, y * m, z * m);
  }
  lauf(30);
  buehne.renderer.render(w.szene, w.kamera);
  if (p.has('still')) {
    const k = document.createElement('canvas');
    [k.width, k.height] = [B / 2, H / 2];
    const c = k.getContext('2d')!;
    c.imageSmoothingQuality = 'high';
    c.drawImage(canvas, 0, 0, k.width, k.height);
    (window as unknown as { still: string }).still = k.toDataURL('image/webp', Number(p.get('still')) || 0.7);
    break;
  }
  const img = new Image(B, H);
  img.src = canvas.toDataURL('image/jpeg', 0.92);
  const f = document.createElement('figure');
  f.append(img);
  if (p.has('marken'))
    w.nachBild = (lage) => {
      for (const k of Object.keys(innen.jetzt!.punkte)) {
        const q = lage(k),
          s = document.createElement('span');
        if (!q) continue;
        s.textContent = `• ${k}`;
        s.style.cssText = `position:absolute;left:${q.x - 3}px;top:${q.y - 9}px;color:#fff;text-shadow:0 0 3px #000`;
        f.append(s);
      }
      w.nachBild = null;
    };
  lauf(3);
  document.getElementById('b')!.append(f);
}
const info = buehne.renderer.info.render;
document.title = `fertig ${info.calls} Aufrufe, ${info.triangles} Dreiecke`;
