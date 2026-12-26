/** Entwicklungswerkzeug: rendert Exponate als Bilder für Kontaktbögen und Vorschaubilder. */
import '../src/design/fonts.css';
import { alleTech, ladeKern } from '../src/content/data.ts';
import { useFeldbuch } from '../src/core/feldbuch.ts';
import { ladeExponat } from '../src/exponate/index.ts';
import { Buehne } from '../src/three/buehne.ts';
import { vitrine } from '../src/three/vitrine.ts';

interface Fenster {
  bereit: Promise<string[]>;
  bild(id: string, w: number, h: number, typ?: string, s?: number): Promise<string | null>;
  bogen(ids: string[], w: number, h: number): Promise<string[]>;
  /** Vorschaubild: doppelt groß gerendert und verkleinert */
  klein(id: string, w: number, h: number): Promise<string | null>;
}
const canvas = document.createElement('canvas');
document.body.append(canvas);
// Bilder immer in voller Güte, auch ohne Grafikkarte
useFeldbuch.setState((s) => ({ einstellungen: { ...s.einstellungen, qualitaet: 'hoch' } }));
const buehne = Buehne.erstelle(canvas)!;

/** Beschriftung des zuletzt gezeichneten Exponats */
let unterschrift = '';

async function bild(
  id: string,
  w: number,
  h: number,
  typ = 'image/png',
  s?: number,
  /** Bilder zu je 0,05 s, die das Modell vorher läuft */
  schritte = 40,
): Promise<string | null> {
  const bau = await ladeExponat(id);
  if (!bau) return null;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ex = bau();
  const v = vitrine(buehne.umfeld, ex, { steuerung: false });
  if (s !== undefined) v.regler(s);
  buehne.setze(v);
  for (let i = 0; i < schritte; i++) v.takt?.(0.05, 1 + i * 0.05);
  buehne.renderer.render(v.szene, v.kamera);
  unterschrift = (ex.gruppe.userData.bildtext as string | undefined) ?? '';
  return canvas.toDataURL(typ, 0.86);
}
const f: Fenster = {
  bereit: ladeKern('de').then(() => alleTech().map((t) => t.id)),
  bild,
  async klein(id, w, h) {
    if (!(await bild(id, w * 2, h * 2))) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d')!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(canvas, 0, 0, w, h);
    return c.toDataURL('image/webp', 0.84);
  },
  async bogen(ids, w, h) {
    const fehlt: string[] = [];
    const ziel = document.getElementById('b')!;
    ziel.replaceChildren();
    for (const id of ids) {
      // „name@0.3“ stellt den Regler auf 0,3, „name@0.3@12“ lässt das Modell dazu 12 Schritte laufen
      const [name, stelle, schritte] = id.split('@') as [string, string?, string?];
      const u = await bild(
        name,
        w,
        h,
        'image/png',
        stelle ? Number(stelle) : undefined,
        schritte ? Number(schritte) : undefined,
      ).catch((e: unknown) => (console.error(id, e), null));
      if (!u) {
        fehlt.push(id);
        continue;
      }
      const fig = document.createElement('figure');
      const img = new Image(w, h);
      img.src = u;
      const cap = document.createElement('figcaption');
      cap.textContent = unterschrift ? `${id}: ${unterschrift}` : id;
      fig.append(img, cap);
      ziel.append(fig);
    }
    return fehlt;
  },
};
Object.assign(window, f);
