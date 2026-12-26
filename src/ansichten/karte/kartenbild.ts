import type { MapPoint } from '../../content/types.ts';
import type { KindId } from '../../content/vocab.ts';
import {
  KARTE_B,
  KARTE_H,
  MITTE,
  bogen,
  kartenpfade,
  ladeLand,
  mitteFuer,
  projektion,
  punkt,
} from '../../karte/projektion.ts';
import { entzerrt } from '../../karte/entzerren.ts';
import type { GeoPermissibleObjects } from 'd3-geo';

/**
 * Zeichnet die Weltkarte auf ein Canvas. Ein Ort leuchtet auf, wenn der Zeitzeiger sein Jahr erreicht, und
 * verblasst danach zu einer Spur. Farbe ist die Epoche, Form die Art des Ereignisses. Wege über den Pazifik
 * drehen die Karte, bis kein Rand sie mehr zerreißt.
 */
export interface Station extends MapPoint {
  i: number;
  /** Lage auf der gewöhnlichen Karte */
  x: number;
  y: number;
  /** Lage auf der gestauchten Zeitskala, 0…1 */
  l: number;
  name: string;
  gewicht: number;
  kategorie: string;
  farbe: string;
}
export interface Weg {
  orte: Station[];
  boegen: { von: [number, number]; bis: [number, number]; nach: number }[];
  /** Mittelmeridian der Karte */
  mitte: number;
}
export interface Ansicht {
  lage: number;
  arten: ReadonlySet<string>;
  kategorie: string | null;
  wahl: number | null;
  weg: Weg | null;
}
/** Wie lange ein Ort nachleuchtet, als Anteil der Skala: knapp eine Epoche */
export const NACHLEUCHTEN = 0.05;

export const baueStationen = (
  l: readonly MapPoint[],
  lage: (jahr: number) => number,
  info: (id: string) => { name: string; gewicht: number; kategorie: string; epoche: string } | undefined,
  farbe: (jahr: number, id: string) => string,
): Station[] =>
  [...l]
    .sort((a, b) => a.jahr - b.jahr)
    .flatMap((p) => {
      const t = info(p.tech);
      if (!t) return [];
      const [x, y] = punkt(p.lon, p.lat);
      return [
        {
          ...p,
          i: 0,
          x,
          y,
          l: lage(p.jahr),
          name: t.name,
          gewicht: t.gewicht,
          kategorie: t.kategorie,
          farbe: farbe(p.jahr, p.tech),
        },
      ];
    })
    .map((p, i) => ({ ...p, i }));

/** Bögen nur zu Orten der Verbreitung, jeweils vom nächstgelegenen früheren Ort: eine Vereinfachung, kein Reiseweg */
export function baueWeg(alle: readonly Station[], id: string): Weg {
  const orte = alle.filter((p) => p.tech === id);
  const boegen = orte.flatMap((p, n): Weg['boegen'] => {
    if (p.art !== 'verbreitung') return [];
    const vor = orte.slice(0, n).filter((q) => q.jahr < p.jahr);
    if (!vor.length) return [];
    const nah = vor.reduce((a, b) => (grad(b, p) < grad(a, p) ? b : a));
    return grad(nah, p) < 0.5 ? [] : [{ von: [nah.lon, nah.lat], bis: [p.lon, p.lat], nach: p.i }];
  });
  return { orte, boegen, mitte: mitteFuer(orte) };
}
/** Winkelabstand auf der Kugel in Grad */
export function grad(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180,
    c =
      Math.sin(a.lat * r) * Math.sin(b.lat * r) +
      Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((a.lon - b.lon) * r);
  return Math.acos(Math.min(1, Math.max(-1, c))) / r;
}

/** Zeichen je Art, Mittelpunkt 0/0, Radius r */
export function form(c: CanvasRenderingContext2D, art: KindId, r: number): void {
  c.beginPath();
  if (art === 'erfindung') {
    // Abschlag mit gebrochener Ecke wie die Zeitmarke
    c.moveTo(-r * 0.8, -r);
    c.lineTo(r * 0.15, -r);
    c.lineTo(r * 0.8, -r * 0.35);
    c.lineTo(r * 0.8, r);
    c.lineTo(-r * 0.8, r);
  } else if (art === 'entdeckung') c.arc(0, 0, r, 0, 7);
  else if (art === 'weiterentwicklung') {
    c.moveTo(0, -r * 1.15);
    c.lineTo(r * 1.05, r * 0.85);
    c.lineTo(-r * 1.05, r * 0.85);
  } else if (art === 'verbreitung') {
    c.moveTo(0, -r * 1.2);
    c.lineTo(r * 1.2, 0);
    c.lineTo(0, r * 1.2);
    c.lineTo(-r * 1.2, 0);
  } else c.rect(-r * 1.1, -r * 0.62, r * 2.2, r * 1.24);
  c.closePath();
}

interface Beschriftung {
  i: number;
  x: number;
  y: number;
}

export class Kartenbild {
  private c: CanvasRenderingContext2D;
  private erde: GeoPermissibleObjects | null = null;
  private pfade: ReturnType<typeof kartenpfade> | null = null;
  /** Mittelmeridian jetzt und das Ziel der Drehung */
  private mitte = MITTE;
  private drehung: { von: number; nach: number; t: number } | null = null;
  /** Lage aller Orte beim jetzigen Mittelmeridian */
  private xy: [number, number][] = [];
  private b = 1;
  private h = 1;
  private dpr = 1;
  /** Ausschnitt: Bildpunkte je Karteneinheit und Verschiebung */
  k = 1;
  tx = 0;
  ty = 0;
  private ziel: { k: number; tx: number; ty: number } | null = null;
  private raf = 0;
  private letztes = 0;
  private an: Ansicht | null = null;
  private stationen: Station[] = [];
  private versatz: [number, number][] = [];
  private zeigt = new Map<number, 0 | 1 | 2 | 3>();
  private wellen = new Map<number, number>();
  /** Orte eines Weges, auseinandergerückt, damit keine Nummer eine andere verdeckt */
  private gespreizt = new Map<number, [number, number]>();
  private davor = -1;
  private unter: number | null = null;
  private wegPfade: { p: Path2D; nach: number }[] = [];
  private rahmen = { oben: 0, unten: 0 };
  beiSchau: (() => void) | null = null;

  private canvasEl: HTMLCanvasElement;
  private ruhig: () => boolean;

  constructor(canvasEl: HTMLCanvasElement, ruhig: () => boolean) {
    this.canvasEl = canvasEl;
    this.ruhig = ruhig;
    this.c = canvasEl.getContext('2d')!;
    void ladeLand().then((g) => {
      this.erde = g;
      this.projiziere(this.mitte);
      this.male();
    });
  }
  /** Umrisse, Orte und Bögen für einen Mittelmeridian neu berechnen */
  private projiziere(mitte: number): void {
    const p = projektion(mitte);
    this.mitte = mitte;
    if (this.erde) this.pfade = kartenpfade(this.erde, mitte);
    this.xy = this.stationen.map((q) => p([q.lon, q.lat]) ?? [0, 0]);
    this.wegPfade =
      this.an?.weg?.boegen.map((q) => ({ p: new Path2D(bogen(q.von, q.bis, mitte)), nach: q.nach })) ?? [];
  }
  private drehe(nach: number, sofort: boolean): void {
    if (nach === (this.drehung?.nach ?? this.mitte)) return;
    if (sofort) {
      this.drehung = null;
      this.projiziere(nach);
    } else this.drehung = { von: this.mitte, nach, t: 0 };
  }
  setze(st: Station[]): void {
    this.stationen = st;
    // Orte derselben Stadt rücken in einer Spirale auseinander
    const g: Station[][] = [];
    this.versatz = st.map(() => [0, 0]);
    for (const p of st) {
      const h = g.find((q) => Math.hypot(q[0]!.x - p.x, q[0]!.y - p.y) < 0.8);
      if (h) h.push(p);
      else g.push([p]);
    }
    for (const q of g)
      q.forEach(
        (p, n) =>
          (this.versatz[p.i] = n
            ? [Math.cos(n * 2.4) * 5.4 * Math.sqrt(n), Math.sin(n * 2.4) * 5.4 * Math.sqrt(n)]
            : [0, 0]),
      );
    this.projiziere(this.mitte);
    this.male();
  }
  zeige(a: Ansicht): void {
    const neuerWeg = a.weg !== this.an?.weg,
      erstes = !this.an;
    if (this.davor >= 0 && a.lage > this.davor && a.lage - this.davor < 0.03 && !this.ruhig()) {
      const jetzt = performance.now();
      for (const p of this.stationen)
        if (p.l > this.davor && p.l <= a.lage && this.sichtbar(p, a)) this.wellen.set(p.i, jetzt);
    }
    this.davor = a.lage;
    this.an = a;
    if (neuerWeg) {
      this.projiziere(this.mitte);
      this.drehe(a.weg?.mitte ?? MITTE, erstes || this.ruhig());
    }
    this.male();
  }
  masse(b: number, h: number, rahmen: { oben: number; unten: number }): void {
    const erst = this.b === 1,
      lx = (this.b / 2 - this.tx) / this.k,
      ly = (this.h / 2 - this.ty) / this.k,
      war = this.k / this.passt();
    this.b = b;
    this.h = h;
    this.rahmen = rahmen;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvasEl.width = Math.round(b * this.dpr);
    this.canvasEl.height = Math.round(h * this.dpr);
    if (erst || war < 1.02) this.einpassen(true);
    else {
      this.k = war * this.passt();
      this.tx = b / 2 - lx * this.k;
      this.ty = h / 2 - ly * this.k;
      this.halte(this);
    }
    this.male();
  }
  /** Kleinster Maßstab: ganze Breite; auf hochkanten Bühnen so groß, dass die Höhe ausgenutzt ist */
  private passt(): number {
    const f = this.h - this.rahmen.oben - this.rahmen.unten;
    return Math.max(this.b / KARTE_B, Math.min(f / KARTE_H, (this.b / KARTE_B) * 1.9));
  }
  private halte(z: { k: number; tx: number; ty: number }): void {
    const { b, h, rahmen: r } = this,
      wb = KARTE_B * z.k,
      hb = KARTE_H * z.k,
      f = h - r.oben - r.unten;
    z.tx = wb <= b ? (b - wb) / 2 : Math.min(b * 0.12, Math.max(b * 0.88 - wb, z.tx));
    z.ty =
      hb <= f
        ? r.oben + (f - hb) / 2
        : Math.min(r.oben + f * 0.2, Math.max(h - r.unten - f * 0.2 - hb, z.ty));
  }
  get vergroessert(): boolean {
    return this.k > this.passt() * 1.02;
  }
  einpassen(sofort = false): void {
    const k = this.passt(),
      z = { k, tx: this.b / 2 - KARTE_B * 0.53 * k, ty: 0 };
    this.fahre(z, sofort);
  }
  private fahre(z: { k: number; tx: number; ty: number }, sofort = false): void {
    this.halte(z);
    if (sofort || this.ruhig()) {
      Object.assign(this, z);
      this.ziel = null;
    } else this.ziel = z;
    this.beiSchau?.();
    this.male();
  }
  schiebe(dx: number, dy: number): void {
    this.ziel = null;
    this.tx += dx;
    this.ty += dy;
    this.halte(this);
    this.male();
  }
  zoome(faktor: number, x = this.b / 2, y = this.h / 2, sofort = true): void {
    const von = this.ziel && !sofort ? this.ziel : { k: this.k, tx: this.tx, ty: this.ty };
    const p = this.passt(),
      k = Math.min(p * 12, Math.max(p, von.k * faktor)),
      f = k / von.k;
    this.fahre({ k, tx: x - (x - von.tx) * f, ty: y - (y - von.ty) * f }, sofort);
  }
  /** Ausschnitt um mehrere Orte legen */
  umfasse(l: readonly Station[]): void {
    if (!l.length) return this.einpassen();
    const m = this.drehung?.nach ?? this.mitte,
      o = l.map((p) => punkt(p.lon, p.lat, m)),
      xs = o.map((p) => p[0]),
      ys = o.map((p) => p[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    const f = this.h - this.rahmen.oben - this.rahmen.unten;
    const k = Math.max(this.passt(), Math.min(this.passt() * 5, this.b / (x1 - x0 + 90), f / (y1 - y0 + 70)));
    this.fahre({
      k,
      tx: this.b / 2 - ((x0 + x1) / 2) * k,
      ty: this.rahmen.oben + f / 2 - ((y0 + y1) / 2) * k,
    });
  }
  /** Ort ins Bild holen, falls er außerhalb liegt */
  hole(p: Station): void {
    const [x, y] = this.ort(p);
    if (x > 40 && x < this.b - 40 && y > this.rahmen.oben + 10 && y < this.h - this.rahmen.unten - 20) return;
    const [mx, my] = punkt(p.lon, p.lat, this.drehung?.nach ?? this.mitte);
    this.fahre({ k: this.k, tx: this.b / 2 - mx * this.k, ty: this.h / 2 - my * this.k });
  }
  private wahrerOrt(p: Station): [number, number] {
    const o = this.xy[p.i] ?? [p.x, p.y];
    return [o[0] * this.k + this.tx, o[1] * this.k + this.ty];
  }
  private ort(p: Station): [number, number] {
    const z = this.gespreizt.get(p.i);
    if (z) return z;
    const o = this.wahrerOrt(p),
      v = this.versatz[p.i] ?? [0, 0];
    return [o[0] + v[0], o[1] + v[1]];
  }
  private sichtbar(p: Station, a = this.an!): boolean {
    if (p.l > a.lage + 1e-9) return false;
    if (a.weg) return a.weg.orte.includes(p);
    return a.arten.has(p.art) && (!a.kategorie || a.kategorie === p.kategorie);
  }
  /** Orte unter dem Zeiger, die nächsten zuerst */
  treffer(x: number, y: number, weit: number): number[] {
    if (!this.an) return [];
    return this.stationen
      .filter((p) => this.sichtbar(p))
      .map((p) => ({
        i: p.i,
        d: Math.hypot(...(this.ort(p).map((v, n) => v - (n ? y : x)) as [number, number])),
      }))
      .filter((q) => q.d < weit)
      .sort((a, b) => a.d - b.d)
      .map((q) => q.i);
  }
  schwebe(i: number | null): void {
    if (i === this.unter) return;
    this.unter = i;
    this.male();
  }
  male = (): void => {
    if (!this.raf) this.raf = requestAnimationFrame(this.bild);
  };
  private bild = (jetzt: number): void => {
    this.raf = 0;
    let weiter = false;
    if (this.drehung) {
      const d = this.drehung;
      d.t = Math.min(1, d.t + Math.min(0.05, (jetzt - (this.letztes || jetzt)) / 1000) / 1.1);
      const f = d.t * d.t * (3 - 2 * d.t);
      if (d.t >= 1) this.drehung = null;
      else weiter = true;
      this.projiziere(d.t >= 1 ? d.nach : d.von + (d.nach - d.von) * f);
    }
    this.letztes = jetzt;
    if (this.ziel) {
      const z = this.ziel,
        f = 0.16;
      // Zoom geometrisch, damit sich die Fahrt gleichmäßig anfühlt
      const k = this.k * (z.k / this.k) ** f,
        g = z.k === this.k ? f : (k - this.k) / (z.k - this.k);
      this.tx += (z.tx - this.tx) * g;
      this.ty += (z.ty - this.ty) * g;
      this.k = k;
      if (Math.abs(z.tx - this.tx) + Math.abs(z.ty - this.ty) < 0.4 && Math.abs(z.k / this.k - 1) < 0.002) {
        Object.assign(this, z);
        this.ziel = null;
      } else weiter = true;
    }
    this.zeichne(jetzt);
    if (this.wellen.size) weiter = true;
    if (weiter) this.male();
    else this.letztes = 0;
  };
  private zeichne(jetzt: number): void {
    const { c, an, k, tx, ty, dpr } = this;
    if (!an) return;
    this.gespreizt = new Map(
      entzerrt(
        (an.weg?.orte ?? []).map((p) => ({ n: p.i, p: this.wahrerOrt(p) })),
        23,
      ).map((q) => [q.n, q.z]),
    );
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    if (this.pfade) {
      const { land, rand, netz } = this.pfade;
      c.setTransform(k * dpr, 0, 0, k * dpr, tx * dpr, ty * dpr);
      c.fillStyle = '#171c21';
      c.fill(rand);
      c.lineWidth = 0.6 / k;
      c.strokeStyle = 'rgba(151,162,159,0.16)';
      c.stroke(netz);
      c.fillStyle = '#39434b';
      c.fill(land);
      c.lineWidth = 0.8 / k;
      c.lineJoin = 'round';
      c.strokeStyle = '#5b6871';
      c.stroke(land);
      for (const w of this.wegPfade) {
        const p = this.stationen[w.nach]!;
        if (p.l > an.lage + 1e-9) continue;
        c.lineWidth = 1.8 / k;
        c.strokeStyle = p.farbe;
        c.setLineDash([7 / k, 5 / k]);
        c.stroke(w.p);
        c.setLineDash([]);
      }
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hell: { p: Station; x: number; y: number; r: number; a: number }[] = [];
    for (const p of this.stationen) {
      if (!this.sichtbar(p)) continue;
      const [x, y] = this.ort(p);
      if (x < -20 || y < -20 || x > this.b + 20 || y > this.h + 20) continue;
      const a = an.weg ? 1 : Math.max(0, 1 - (an.lage - p.l) / NACHLEUCHTEN);
      if (a > 0 || p.i === an.wahl || p.i === this.unter) hell.push({ p, x, y, a: Math.max(a, 0.6), r: 0 });
      else {
        c.globalAlpha = 0.62;
        c.fillStyle = p.farbe;
        c.beginPath();
        c.arc(x, y, 1.9, 0, 7);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    for (const [i, t] of this.wellen) {
      const f = (jetzt - t) / 900,
        p = this.stationen[i]!;
      if (f >= 1) {
        this.wellen.delete(i);
        continue;
      }
      const [x, y] = this.ort(p);
      c.globalAlpha = (1 - f) * 0.7;
      c.strokeStyle = p.farbe;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(x, y, 6 + 20 * (1 - (1 - f) ** 3), 0, 7);
      c.stroke();
    }
    hell.sort((a, b) => a.a - b.a || a.p.gewicht - b.p.gewicht);
    if (an.weg)
      for (const q of hell) {
        const [x, y] = this.wahrerOrt(q.p);
        if (Math.hypot(x - q.x, y - q.y) < 5) continue;
        c.strokeStyle = q.p.farbe;
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(q.x, q.y);
        c.stroke();
      }
    for (const q of hell) {
      const gewaehlt = q.p.i === an.wahl,
        r = an.weg ? 9 : (3.4 + q.p.gewicht * 1.1) * (0.72 + 0.28 * q.a) + (gewaehlt ? 2.5 : 0);
      q.r = r;
      c.globalAlpha = 0.35 + 0.65 * q.a;
      c.save();
      c.translate(q.x, q.y);
      form(c, q.p.art, r);
      c.lineWidth = gewaehlt ? 6 : 3.5;
      c.strokeStyle = gewaehlt ? '#e4e8e5' : '#171c21';
      c.stroke();
      c.fillStyle = q.p.farbe;
      c.fill();
      if (gewaehlt) {
        c.lineWidth = 2;
        c.strokeStyle = '#171c21';
        c.stroke();
        c.fill();
      }
      if (an.weg) {
        c.fillStyle = '#12161a';
        c.font = '700 12px "Geologica Variable", sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(String(an.weg.orte.indexOf(q.p) + 1), 0, q.p.art === 'weiterentwicklung' ? 2 : 0.5);
      }
      c.restore();
    }
    c.globalAlpha = 1;
    this.beschrifte(hell);
  }
  /** Namen an die wichtigsten Orte; wer schon beschriftet ist, behält Platz und Seite, solange es passt */
  /** Was über der Karte liegt: Jahreszahl und Lupe */
  ecken: HTMLElement[] = [];
  private beschrifte(hell: { p: Station; x: number; y: number; r: number; a: number }[]): void {
    const { c, an } = this,
      w = an!.weg,
      viele = w ? 12 : this.b < 620 ? 5 : 11;
    c.font = '560 13px "Geologica Variable", sans-serif';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    const rang = (q: (typeof hell)[number]): number =>
      (q.p.i === an!.wahl || q.p.i === this.unter ? 100 : 0) +
      q.p.gewicht +
      q.a * 1.4 +
      (this.zeigt.has(q.p.i) ? 0.9 : 0);
    const l = [...hell].sort((a, b) => rang(b) - rang(a)),
      belegt: number[][] = hell.map((q) => [
        q.x - q.r * 1.25 - 1,
        q.y - q.r - 1,
        q.x + q.r * 1.25 + 1,
        q.y + q.r + 1,
      ]);
    for (const e of this.ecken)
      belegt.push([
        e.offsetLeft - 4,
        e.offsetTop - 4,
        e.offsetLeft + e.offsetWidth + 4,
        e.offsetTop + e.offsetHeight + 4,
      ]);
    const neu = new Map<number, 0 | 1 | 2 | 3>(),
      namen = new Set<string>(),
      texte: (Beschriftung & { t: string; b: number })[] = [];
    for (const q of l) {
      if (neu.size >= viele) break;
      const t = w ? q.p.ort.split(',')[0]! : q.p.name,
        fest = q.p.i === an!.wahl || q.p.i === this.unter;
      if (!w && namen.has(t) && !fest) continue;
      const b = c.measureText(t).width,
        d = q.r * 1.25 + 4,
        alt = this.zeigt.get(q.p.i);
      const wahl: [number, number][] = [
        [q.x + d, q.y - 9],
        [q.x - d - b, q.y - 9],
        [q.x - b / 2, q.y - d - 17],
        [q.x - b / 2, q.y + d - 1],
      ];
      const folge = ([alt ?? 0, 0, 1, 2, 3] as const).filter((v, n, a) => a.indexOf(v) === n);
      const s = folge.find((v) => {
        const [x, y] = wahl[v]!,
          r = [x - 2, y, x + b + 2, y + 18];
        return (
          r[0]! > 4 &&
          r[2]! < this.b - 4 &&
          r[1]! > this.rahmen.oben * 0.5 &&
          r[3]! < this.h - this.rahmen.unten + 8 &&
          belegt.every((o) => r[2]! < o[0]! || r[0]! > o[2]! || r[3]! < o[1]! || r[1]! > o[3]!)
        );
      });
      if (s === undefined && !fest) continue;
      const [x, y] = wahl[s ?? 0]!;
      belegt.push([x - 2, y, x + b + 2, y + 18]);
      neu.set(q.p.i, s ?? 0);
      namen.add(t);
      texte.push({ i: q.p.i, x, y: y + 9.5, t, b });
    }
    this.zeigt = neu;
    c.lineJoin = 'round';
    for (const t of texte) {
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(23,28,33,0.88)';
      c.strokeText(t.t, t.x, t.y);
      c.fillStyle = t.i === an!.wahl || t.i === this.unter ? '#ffffff' : '#e4e8e5';
      c.fillText(t.t, t.x, t.y);
    }
  }
  entsorge(): void {
    cancelAnimationFrame(this.raf);
    this.raf = -1;
  }
}
