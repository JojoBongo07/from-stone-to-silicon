import { bildVon } from '../../bilder/index.ts';
import { epoche, epochenfarbe, kategorieName } from '../../content/data.ts';
import type { Edge, Epoch, TechCore } from '../../content/types.ts';
import { datumKurz } from '../../core/time.ts';
import { KATEGORIE_PFADE } from '../../ui/Icon.tsx';
import { trennbar } from '../../content/trennung.ts';
import { EPOCHENSILBEN } from './trennung.ts';
import { KB, KH, kurve, kurvenpunkt, type Anordnung, type Knoten } from './anordnung.ts';

/**
 * Canvas-Renderer des Baums. Gezeichnet wird nur, was sichtbar ist, und nur, wenn sich etwas
 * ändert. Mit der Vergrößerung wechselt die Darstellung: Farbzellen → Zellen mit Namen →
 * Knoten mit Bild, Datum und Kurztext.
 */
export interface Sicht {
  x: number;
  y: number;
  k: number;
}
export interface Hervorhebung {
  aktiv: string | null;
  /** Knoten in voller Stärke; null = alle */
  menge: ReadonlySet<string> | null;
  /** nur diese Kanten zeigen; null = alle */
  kanten: ReadonlySet<Edge> | null;
  /** Reihenfolge eines Pfades (verbindet auch ohne direkte Kante) */
  pfad: readonly string[] | null;
  /** Eine Linie ist eingerahmt: ein Pfad, eine Verbindung, alle Vorläufer oder Folgen */
  linie: boolean;
  gelesen: Readonly<Record<string, number>>;
}

const FLINT = '#1b2025',
  KREIDE = '#e4e8e5',
  LEISE = '#a9b4b1',
  LINIE = '#39424a',
  BRUCH = '#2a3138';
const SCHRIFT = "'Geologica Variable', 'Segoe UI', system-ui, sans-serif";
const BAHNSCHRIFT = `460 11.5px ${SCHRIFT}`;
export const K_MIN = 0.04;
export const K_MAX = 2.6;
export const RAND_OBEN = 44;
/** Breite des Streifens, in dem die Namen der Bahnen stehen */
export const BAHNNAME = 168;

export class Baumbild {
  sicht: Sicht = { x: 0, y: 0, k: 0.2 };
  b = 1;
  h = 1;
  /** Unterkante der Werkzeugleiste, die links oben über der Leinwand liegt */
  leisteUnten = RAND_OBEN;
  /** Von einer Tafel verdeckter Rand; begrenzt wird der freie Teil */
  verdeckt = { rechts: 0, unten: 0 };
  private dpr = 1;
  private raf = 0;
  private c: CanvasRenderingContext2D;
  private bilder = new Map<string, HTMLImageElement | null>();
  private icons = new Map<string, Path2D>();
  private umbruch = new Map<string, string[]>();
  private a!: Anordnung;
  private techs = new Map<string, TechCore>();
  private kanten: { e: Edge; c: ReturnType<typeof kurve> }[] = [];
  private hell: Hervorhebung = {
    aktiv: null,
    menge: null,
    kanten: null,
    pfad: null,
    linie: false,
    gelesen: {},
  };
  private schwebt: string | null = null;
  private schwebtKante: Edge | null = null;
  private flug: { von: Sicht; nach: Sicht; t: number; dauer: number } | null = null;
  private zuletzt = 0;
  /** Der ganze Baum ist eingerahmt und niemand hat seither verschoben */
  ganz = false;
  /** Wird nach jedem Bild gerufen (Übersichtskarte, Beschriftungen) */
  nachBild: (() => void) | null = null;

  private readonly canvas: HTMLCanvasElement;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: false })!;
    void document.fonts?.ready.then(() => {
      this.umbruch.clear();
      this.anstoss();
    });
  }

  setze(a: Anordnung, techs: readonly TechCore[], kanten: readonly Edge[]): void {
    this.a = a;
    this.techs = new Map(techs.map((t) => [t.id, t]));
    this.kanten = kanten
      .filter((e) => a.nach.has(e.a) && a.nach.has(e.b))
      .map((e) => ({ e, c: kurve(a.nach.get(e.a)!, a.nach.get(e.b)!) }));
    this.anstoss();
  }
  hebe(h: Partial<Hervorhebung>): void {
    Object.assign(this.hell, h);
    this.anstoss();
  }
  groesse(b: number, h: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.b = b;
    this.h = h;
    this.canvas.width = Math.round(b * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.male();
  }

  /* ---- Sicht ---- */
  begrenze(s: Sicht): Sicht {
    const k = Math.min(K_MAX, Math.max(K_MIN, s.k));
    const { breite, hoehe } = this.a;
    const lx = (this.b - this.verdeckt.rechts) / k,
      ly = (this.h - RAND_OBEN - this.verdeckt.unten) / k;
    const luft = 0.42;
    return {
      k,
      x: Math.min(breite - lx * (1 - luft), Math.max(-lx * luft, s.x)),
      y: Math.min(hoehe - ly * (1 - luft), Math.max(-ly * luft, s.y)),
    };
  }
  setzeSicht(s: Sicht): void {
    this.flug = null;
    this.ganz = false;
    this.sicht = this.begrenze(s);
    this.anstoss();
  }
  zoome(f: number, mx = this.b / 2, my = this.h / 2): void {
    const { x, y, k } = this.sicht;
    const n = Math.min(K_MAX, Math.max(K_MIN, k * f));
    const wx = x + mx / k,
      wy = y + (my - RAND_OBEN) / k;
    this.setzeSicht({ k: n, x: wx - mx / n, y: wy - (my - RAND_OBEN) / n });
  }
  welt(mx: number, my: number): [number, number] {
    return [this.sicht.x + mx / this.sicht.k, this.sicht.y + (my - RAND_OBEN) / this.sicht.k];
  }
  /** Sicht, die eine Menge von Knoten einrahmt; `rechts`/`unten` ist von der Tafel verdeckt */
  rahmen(ids: Iterable<string> | null, rechts = 0, unten = 0, kMax = 0.95, oben = 60, links = 0): Sicht {
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (const n of ids ? [...ids].map((i) => this.a.nach.get(i)) : this.a.knoten) {
      if (!n) continue;
      x0 = Math.min(x0, n.x);
      y0 = Math.min(y0, n.y);
      x1 = Math.max(x1, n.x + KB);
      y1 = Math.max(y1, n.y + KH);
    }
    if (x0 > x1) return this.sicht;
    // `oben`: Platz unter der Werkzeugleiste
    const w = Math.max(80, this.b - rechts - links),
      h = Math.max(80, this.h - RAND_OBEN - unten - oben);
    const k = Math.min(kMax, Math.max(K_MIN, Math.min((w - 28) / (x1 - x0 + 50), (h - 24) / (y1 - y0 + 40))));
    return { k, x: (x0 + x1) / 2 - (links + w / 2) / k, y: (y0 + y1) / 2 - (oben + h / 2) / k };
  }
  /** Der ganze Baum; links bleibt Platz für die Namen der Bahnen */
  zeigeAlles(rechts: number, unten: number, ruhig: boolean): void {
    this.fliege(this.rahmen(null, rechts, unten, 0.6, 60, BAHNNAME), ruhig);
    this.ganz = true;
  }
  fliege(nach: Sicht, ruhig: boolean): void {
    const z = this.begrenze(nach);
    if (ruhig) return this.setzeSicht(z);
    const s = this.sicht;
    const weit =
      Math.hypot((z.x - s.x) * Math.min(z.k, s.k), (z.y - s.y) * Math.min(z.k, s.k)) / this.b +
      Math.abs(Math.log(z.k / s.k));
    if (weit < 0.004) return this.setzeSicht(z);
    this.flug = { von: { ...s }, nach: z, t: 0, dauer: Math.min(1.1, 0.35 + weit * 0.28) };
    this.anstoss();
  }

  /* ---- Treffer ---- */
  knotenBei(mx: number, my: number): string | null {
    const [wx, wy] = this.welt(mx, my);
    const luft = Math.max(0, 5 / this.sicht.k - 3);
    let best: string | null = null,
      abst = Infinity;
    for (const n of this.a.knoten) {
      const dx = Math.max(n.x - wx, 0, wx - n.x - KB),
        dy = Math.max(n.y - wy, 0, wy - n.y - KH);
      const d = Math.hypot(dx, dy);
      if (d <= luft && d < abst && this.stark(n.id)) {
        best = n.id;
        abst = d;
      }
    }
    return best;
  }
  kanteBei(mx: number, my: number): Edge | null {
    const [wx, wy] = this.welt(mx, my);
    let best: Edge | null = null,
      abst = 9 / this.sicht.k;
    for (const { e, c } of this.kanten) {
      if (!this.kanteSichtbar(e)) continue;
      if (wx < Math.min(c[0], c[6]) - 60 || wx > Math.max(c[0], c[6]) + 60) continue;
      for (let i = 1; i < 40; i++) {
        const [px, py] = kurvenpunkt(c, i / 40);
        const d = Math.hypot(px - wx, py - wy);
        if (d < abst) {
          abst = d;
          best = e;
        }
      }
    }
    return best;
  }
  schwebe(id: string | null, kante: Edge | null): boolean {
    if (id === this.schwebt && kante === this.schwebtKante) return false;
    this.schwebt = id;
    this.schwebtKante = kante;
    this.anstoss();
    return true;
  }
  bildschirm(id: string): { x: number; y: number; b: number; h: number } | null {
    const n = this.a.nach.get(id);
    if (!n) return null;
    const { x, y, k } = this.sicht;
    return { x: (n.x - x) * k, y: (n.y - y) * k + RAND_OBEN, b: KB * k, h: KH * k };
  }
  kantenmitte(e: Edge): [number, number] | null {
    const k = this.kanten.find((q) => q.e === e);
    if (!k) return null;
    const [x, y] = kurvenpunkt(k.c, 0.5);
    return [(x - this.sicht.x) * this.sicht.k, (y - this.sicht.y) * this.sicht.k + RAND_OBEN];
  }

  /* ---- Zeichnen ---- */
  anstoss = (): void => {
    if (!this.raf) this.raf = requestAnimationFrame(this.schritt);
  };
  private schritt = (jetzt: number): void => {
    this.raf = 0;
    const dt = Math.min(0.05, this.zuletzt ? (jetzt - this.zuletzt) / 1000 : 0.016);
    if (this.flug) {
      const f = this.flug;
      f.t = Math.min(1, f.t + dt / f.dauer);
      const s = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      const k = Math.exp(Math.log(f.von.k) + (Math.log(f.nach.k) - Math.log(f.von.k)) * s);
      // Mitte führen, damit Zoom und Weg zusammenpassen
      const m = (q: Sicht): [number, number] => [
        q.x + this.b / 2 / q.k,
        q.y + (this.h - RAND_OBEN) / 2 / q.k,
      ];
      const [ax, ay] = m(f.von),
        [bx, by] = m(f.nach);
      this.sicht = {
        k,
        x: ax + (bx - ax) * s - this.b / 2 / k,
        y: ay + (by - ay) * s - (this.h - RAND_OBEN) / 2 / k,
      };
      if (f.t >= 1) this.flug = null;
      else {
        this.zuletzt = jetzt;
        this.anstoss();
      }
    } else this.zuletzt = 0;
    this.male();
  };

  private stark(id: string): boolean {
    return !this.hell.menge || this.hell.menge.has(id);
  }
  private kanteSichtbar(e: Edge): boolean {
    const { kanten, menge, aktiv, pfad } = this.hell;
    if (pfad) return false;
    if (kanten) return kanten.has(e);
    if (menge) return menge.has(e.a) && menge.has(e.b);
    return !aktiv || true;
  }

  male(): void {
    if (!this.a) return;
    const c = this.c;
    const { x: sx, y: sy, k } = this.sicht;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = FLINT;
    c.fillRect(0, 0, this.b, this.h);

    const vx1 = sx + this.b / k,
      vy1 = sy + (this.h - RAND_OBEN) / k;
    // Epochen als kaum getönte Schichten
    for (const [i, e] of this.a.epochen.entries()) {
      const x0 = (e.x0 - sx) * k,
        x1 = (e.x1 - sx) * k;
      if (x1 < 0 || x0 > this.b) continue;
      if (i % 2) {
        c.fillStyle = '#1f252a';
        c.fillRect(x0, RAND_OBEN, x1 - x0, this.h);
      }
    }
    // Bahngrenzen
    c.strokeStyle = LINIE;
    c.lineWidth = 1;
    c.globalAlpha = 0.6;
    c.beginPath();
    for (const b of this.a.bahnen) {
      const y = Math.round((b.y - sy) * k + RAND_OBEN) + 0.5;
      if (y > RAND_OBEN && y < this.h) {
        c.moveTo(0, y);
        c.lineTo(this.b, y);
      }
    }
    c.stroke();
    c.globalAlpha = 1;

    c.save();
    c.beginPath();
    c.rect(0, RAND_OBEN, this.b, this.h);
    c.clip();
    c.translate(-sx * k, RAND_OBEN - sy * k);
    c.scale(k, k);
    this.maleKanten(sx, sy, vx1, vy1, k);
    this.malePfad(k);
    const sichtbar = this.a.knoten.filter((n) => n.x + KB > sx && n.x < vx1 && n.y + KH > sy && n.y < vy1);
    if (k < 0.34) this.maleZellen(sichtbar, k);
    else for (const n of sichtbar) this.maleKnoten(n, k);
    c.restore();

    if (k < 0.34) this.maleSchlagworte(sichtbar, k, sx, sy);
    this.maleKopf(sx, k);
    this.maleBahnnamen(sy, k);
    this.nachBild?.();
  }

  private maleKanten(x0: number, y0: number, x1: number, y1: number, k: number): void {
    const c = this.c;
    const { aktiv, menge, kanten, pfad } = this.hell;
    if (pfad) return;
    const fokus = this.schwebt ?? aktiv;
    const dicht = this.kanten.length > 900 && k < 0.2 && !menge && !kanten;
    const gruppen = new Map<string, { p: Path2D; f: string; typ: string; stark: boolean }>();
    for (const { e, c: q } of this.kanten) {
      if (!this.kanteSichtbar(e)) continue;
      const am = fokus === e.a || fokus === e.b || e === this.schwebtKante;
      if (dicht && !am && e.typ !== 'technisch') continue;
      const lx = Math.min(q[0], q[6]) - 30,
        hx = Math.max(q[0], q[6]) + 30,
        ly = Math.min(q[1], q[7]) - 20,
        hy = Math.max(q[1], q[7]) + 20;
      if (hx < x0 || lx > x1 || hy < y0 || ly > y1) continue;
      const ep = this.techs.get(e.a)!.epoche;
      const key = `${ep}|${e.typ}|${am}`;
      let g = gruppen.get(key);
      if (!g) gruppen.set(key, (g = { p: new Path2D(), f: epochenfarbe(ep).flint, typ: e.typ, stark: am }));
      g.p.moveTo(q[0], q[1]);
      g.p.bezierCurveTo(q[2], q[3], q[4], q[5], q[6], q[7]);
    }
    const w = 1 / k;
    const eng = !!(menge || kanten);
    for (const stark of [false, true])
      for (const g of gruppen.values()) {
        if (g.stark !== stark) continue;
        c.strokeStyle = g.f;
        c.globalAlpha = stark ? 1 : fokus && !eng ? 0.16 : eng ? 0.75 : 0.42;
        const dick =
          (stark ? 1.6 : 1) * (g.typ === 'technisch' ? 2.2 : 1.1) * Math.max(0.55 * w, Math.min(1, w));
        c.lineWidth = dick;
        c.setLineDash(g.typ === 'plausibel' ? [dick * 1.2, dick * 3.4] : []);
        c.lineCap = g.typ === 'plausibel' ? 'round' : 'butt';
        if (g.typ === 'parallel') {
          c.lineWidth = dick * 3.2;
          c.stroke(g.p);
          c.strokeStyle = FLINT;
          c.globalAlpha = 1;
          c.lineWidth = dick * 1.5;
        }
        c.stroke(g.p);
      }
    c.setLineDash([]);
    c.globalAlpha = 1;
  }

  private malePfad(k: number): void {
    const { pfad } = this.hell;
    if (!pfad) return;
    const c = this.c;
    c.strokeStyle = KREIDE;
    c.lineWidth = Math.max(2.4, 1.8 / k);
    c.beginPath();
    for (let i = 1; i < pfad.length; i++) {
      const a = this.a.nach.get(pfad[i - 1]!),
        b = this.a.nach.get(pfad[i]!);
      if (!a || !b) continue;
      const q = kurve(a, b);
      c.moveTo(q[0], q[1]);
      c.bezierCurveTo(q[2], q[3], q[4], q[5], q[6], q[7]);
    }
    c.stroke();
  }

  /** Umriss mit abgeschlagener Ecke */
  private zelle(x: number, y: number, b: number, h: number, ab: number): void {
    const c = this.c;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + b - ab, y);
    c.lineTo(x + b, y + ab);
    c.lineTo(x + b, y + h);
    c.lineTo(x, y + h);
    c.closePath();
  }

  private maleZellen(l: Knoten[], k: number): void {
    const c = this.c;
    for (const n of l) {
      const t = this.techs.get(n.id)!;
      const an = n.id === this.hell.aktiv || n.id === this.schwebt;
      const g = n.gewicht === 3 ? 1 : n.gewicht === 2 ? 0.72 : 0.5;
      const h = Math.max(KH * g, 3 / k),
        b = KB;
      c.globalAlpha = this.stark(n.id) ? 1 : 0.13;
      c.fillStyle = an ? '#ffffff' : epochenfarbe(t.epoche).flint;
      this.zelle(n.x, n.y + (KH - h) / 2, b, h, Math.min(h, b) * 0.32);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** Namen in der Übersicht, wichtige zuerst, ohne Überlappung */
  private maleSchlagworte(l: Knoten[], k: number, sx: number, sy: number): void {
    const c = this.c;
    c.font = `560 12px ${SCHRIFT}`;
    c.textBaseline = 'middle';
    // Die Namen der Bahnen am linken Rand sind schon vergeben
    c.font = BAHNSCHRIFT;
    const belegt = this.bahnen.map((b): [number, number, number, number] => {
      const y = this.bahnnameY(b.y, b.h, sy, k) ?? -99;
      return [0, y - 9, c.measureText(kategorieName(b.kategorie)).width + 18, y + 9];
    });
    c.font = `560 12px ${SCHRIFT}`;
    const wichtig = (n: Knoten): number =>
      (n.id === this.hell.aktiv || n.id === this.schwebt ? 100 : 0) +
      (this.hell.menge && this.stark(n.id) ? 10 : 0) +
      n.gewicht;
    const kandidaten = l.filter((n) => this.stark(n.id)).sort((a, b) => wichtig(b) - wichtig(a));
    const rechts = this.b - this.verdeckt.rechts,
      unten = this.h - this.verdeckt.unten;
    const max = Math.round((this.b * this.h) / 9000);
    let zahl = 0;
    for (const n of kandidaten) {
      if (zahl >= max) break;
      const name = this.techs.get(n.id)!.name;
      const w = c.measureText(name).width + 8;
      // Am rechten Rand rückt der Name nach links, statt abgeschnitten zu werden
      const nx = (n.x - sx) * k,
        y = (n.y + KH / 2 - sy) * k + RAND_OBEN + Math.max(11, KH * k * 0.5 + 8);
      const x = Math.max(4, Math.min(nx, rechts - w - 2));
      if (y > unten - 8 || nx > rechts - 4 || nx + KB * k < 4) continue;
      const r: [number, number, number, number] = [x - 3, y - 8, x + w, y + 8];
      if (belegt.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue;
      belegt.push(r);
      zahl++;
      c.fillStyle = FLINT;
      c.globalAlpha = 0.78;
      c.fillRect(r[0], r[1] + 1, r[2] - r[0] - 2, 15);
      c.globalAlpha = 1;
      c.fillStyle = n.id === this.schwebt || n.id === this.hell.aktiv ? '#ffffff' : KREIDE;
      c.fillText(name, x, y);
    }
  }

  private maleKnoten(n: Knoten, k: number): void {
    const c = this.c;
    const t = this.techs.get(n.id)!;
    const f = epochenfarbe(t.epoche);
    const aktiv = n.id === this.hell.aktiv,
      schwebt = n.id === this.schwebt;
    const { x, y } = n;
    c.globalAlpha = this.stark(n.id) ? 1 : 0.14;
    c.fillStyle = aktiv ? KREIDE : schwebt ? '#3b444c' : BRUCH;
    this.zelle(x, y, KB, KH, 11);
    c.fill();
    c.fillStyle = f.roh;
    c.fillRect(x, y, 4, KH);
    const vorn = aktiv ? '#1a1f24' : KREIDE;
    // Bild oder Zeichen
    const bild = k > 0.5 ? this.bild(n.id) : null;
    const tx = x + (bild ? 66 : 46);
    if (bild) {
      c.fillStyle = '#20262b';
      c.fillRect(x + 4, y, 56, KH);
      c.drawImage(bild, x + 4, y, 56, KH);
    } else {
      c.save();
      c.translate(x + 13, y + KH / 2 - 12);
      c.strokeStyle = aktiv ? '#4d5957' : LEISE;
      c.lineWidth = 1.5;
      c.stroke(this.icon(t.kategorie));
      c.restore();
    }
    c.fillStyle = vorn;
    c.textBaseline = 'alphabetic';
    c.font = `600 13px ${SCHRIFT}`;
    const zeilen = this.zeilen(trennbar(t.name), KB - (bild ? 76 : 56));
    const zweite = zeilen.length > 1;
    zeilen.forEach((z, i) => c.fillText(z, tx, y + (zweite ? 17 : 23) + i * 14.5));
    c.font = `400 11px ${SCHRIFT}`;
    c.fillStyle = aktiv ? '#4d5957' : LEISE;
    c.fillText(datumKurz(t.jahr), tx, y + (zweite ? 47 : 40));
    if (this.hell.gelesen[n.id]) {
      c.fillStyle = aktiv ? '#4d5957' : LEISE;
      c.beginPath();
      c.arc(x + KB - 9, y + KH - 9, 2.4, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  private icon(k: TechCore['kategorie']): Path2D {
    let p = this.icons.get(k);
    if (!p) this.icons.set(k, (p = new Path2D(KATEGORIE_PFADE[k])));
    return p;
  }
  private bild(id: string): HTMLImageElement | null {
    const b = this.bilder.get(id);
    if (b !== undefined) return b?.complete && b.naturalWidth ? b : null;
    const u = bildVon(id);
    if (!u) {
      this.bilder.set(id, null);
      return null;
    }
    const i = new Image();
    i.decoding = 'async';
    i.onload = this.anstoss;
    i.src = u;
    this.bilder.set(id, i);
    return null;
  }
  /** Zeilenumbruch auf höchstens zwei Zeilen, notfalls mit Auslassung */
  zeilen(text: string, breite: number): string[] {
    const key = `${breite}|${text}`;
    const alt = this.umbruch.get(key);
    if (alt) return alt;
    const c = this.c;
    const FUGE = '\u00AD';
    // Eine weiche Trennstelle zeigt nur dann einen Strich, wenn dort umbrochen wird
    const sichtbar = (z: string): string => (z.endsWith(FUGE) ? z.slice(0, -1) + '-' : z.trimEnd());
    const l: string[] = [];
    let z = '';
    for (const w of text.match(/[^ \-\u00AD]*[ \-\u00AD]|[^ \-\u00AD]+/g) ?? []) {
      const weiter = z.replace(FUGE, '') + w;
      if (z && c.measureText(sichtbar(weiter)).width > breite) {
        l.push(z);
        z = w;
      } else z = weiter;
    }
    l.push(z);
    const zwei = l.length > 2 ? [l[0]!, l.slice(1).join('').replaceAll(FUGE, '')] : l;
    const r = zwei.map(sichtbar).map((q) => {
      if (c.measureText(q).width <= breite) return q;
      while (q.length > 3 && c.measureText(q + '…').width > breite) q = q.slice(0, -1);
      return q.trimEnd() + '…';
    });
    this.umbruch.set(key, r);
    return r;
  }

  private maleKopf(sx: number, k: number): void {
    const c = this.c;
    c.fillStyle = FLINT;
    c.fillRect(0, 0, this.b, RAND_OBEN);
    c.textBaseline = 'alphabetic';
    for (const e of this.a.epochen) {
      const x0 = (e.x0 - sx) * k,
        x1 = (e.x1 - sx) * k;
      if (x1 < 0 || x0 > this.b) continue;
      const ep = epoche(e.epoche);
      c.fillStyle = epochenfarbe(e.epoche).flint;
      c.fillRect(x0, RAND_OBEN - 6, x1 - x0 - Math.min(2, (x1 - x0) * 0.1), 6);
      const l = Math.max(x0, 0) + (x1 - x0 < 110 ? 4 : 8),
        platz = Math.min(x1, this.b) - l - 3;
      if (platz < 26) continue;
      c.save();
      c.beginPath();
      c.rect(l - 2, 0, platz + 4, RAND_OBEN - 7);
      c.clip();
      c.fillStyle = KREIDE;
      c.font = `600 12.5px ${SCHRIFT}`;
      const zeilen =
        [ep.name, ep.kuerzel].find((n) => c.measureText(n).width <= platz) ?? this.teile(ep, platz);
      if (typeof zeilen === 'string') {
        c.fillText(zeilen, l, 16);
        c.fillStyle = LEISE;
        c.font = `400 11.5px ${SCHRIFT}`;
        if (c.measureText(ep.zeitraum).width <= platz) c.fillText(ep.zeitraum, l, 31);
      } else zeilen.forEach((z, i) => c.fillText(z, l, 16 + i * 14));
      c.restore();
    }
  }
  /** Epochenname in zwei Zeilen, notfalls etwas kleiner. Passt auch das nicht, wird er gekürzt. */
  private teile(ep: Epoch, platz: number): string | string[] {
    const c = this.c,
      silben = EPOCHENSILBEN[ep.id];
    if (silben?.join('') === ep.kuerzel)
      for (const g of [12.5, 11]) {
        c.font = `600 ${g}px ${SCHRIFT}`;
        for (let i = silben.length - 1; i > 0; i--) {
          const l = [silben.slice(0, i).join('') + '-', silben.slice(i).join('')];
          if (l.every((z) => c.measureText(z).width <= platz)) return l;
        }
      }
    c.font = `600 12.5px ${SCHRIFT}`;
    return this.kuerze(ep.kuerzel, platz);
  }
  private kuerze(s: string, b: number): string {
    if (this.c.measureText(s).width <= b) return s;
    while (s.length > 1 && this.c.measureText(s + '…').width > b) s = s.slice(0, -1);
    return s.length > 3 ? s.trimEnd() + '…' : '';
  }

  /** Höhe des Bahnnamens: oben in der Bahn, aber nie unter der Werkzeugleiste. `null`, wenn kein Platz ist */
  private bahnnameY(oben: number, hoch: number, sy: number, k: number): number | null {
    const y0 = (oben - sy) * k + RAND_OBEN,
      y1 = y0 + hoch * k;
    if (y1 < RAND_OBEN + 12 || y0 > this.h || hoch * k < 15) return null;
    const y = Math.max(y0, RAND_OBEN) + 11,
      frei = this.leisteUnten + 13;
    return y >= frei ? y : y1 > frei + 9 ? frei : null;
  }
  /** Auf schmalen Flächen lägen die Namen über der Linie */
  private get bahnen(): Anordnung['bahnen'] {
    return this.hell.linie && this.b - this.verdeckt.rechts < 700 ? [] : this.a.bahnen;
  }
  private maleBahnnamen(sy: number, k: number): void {
    const c = this.c;
    c.font = BAHNSCHRIFT;
    c.textBaseline = 'middle';
    for (const b of this.bahnen) {
      const y = this.bahnnameY(b.y, b.h, sy, k);
      if (y === null) continue;
      const name = kategorieName(b.kategorie);
      const w = c.measureText(name).width;
      c.globalAlpha = 0.86;
      c.fillStyle = FLINT;
      c.fillRect(0, y - 9, w + 18, 18);
      c.globalAlpha = 1;
      c.fillStyle = LEISE;
      c.fillText(name, 9, y);
    }
  }

  gibFrei(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.nachBild = null;
  }
}
