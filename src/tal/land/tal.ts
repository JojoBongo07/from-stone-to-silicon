import * as THREE from 'three';
import { epochenfarbe, tech } from '../../content/data.ts';
import { daempfe, klemme, raeumeAb, sanft, type Programm, type Umfeld } from '../../three/buehne.ts';
import { rauch } from '../../three/landschaft.ts';
import { uZeit } from '../../three/stoff.ts';
import { himmelLicht } from '../../three/umgebung.ts';
import { archivId, juengste } from '../auskunft.ts';
import { BAUTEN_NACH_ID, KOENNEN } from '../koennen.ts';
import { freieHaende, summe } from '../maschine.ts';
import type { BauId, WeltId, Zustand } from '../typen.ts';
import { WELTEN } from '../welten.ts';
import { bauplatz, leitungsmasten, mauern, steinfarbe, verlegt, werk } from './bauwerke.ts';
import { Boden, STOFFFARBE } from './boden.ts';
import { Haeuser } from './haeuser.ts';
import { abstand, inEllipse, karte, kurve, type Karte, type P } from './karte.ts';
import { Klotz, Schar, talStoff, uTal, type Lage } from './klotz.ts';
import { Leute, fahrzeug, tierform, zug, type Fahrzeug, type Orte, type Tierart } from './leute.ts';
import { Nebel } from './nebel.ts';
import { Felder, Wald, type Hindernis } from './pflanzen.ts';

/**
 * Das Tal als Modell auf dem Bohrkern. Das Programm kennt nur den Spielzustand: `zeige` vergleicht ihn mit
 * dem, was schon steht, und lässt wachsen, was fehlt.
 */
export interface Anzeige {
  /** Vorschau: alle Fundorte beschriften */
  probe: boolean;
  namen: (ort: string) => string;
  bau: (b: BauId) => string;
  nachbar: (n: string) => string;
}

const TIERE: Record<WeltId, { wild: Tierart; herde: Tierart }> = {
  aue: { wild: 'hirsch', herde: 'schaf' },
  savanne: { wild: 'antilope', herde: 'rind' },
  kueste: { wild: 'hirsch', herde: 'huhn' },
  hochland: { wild: 'vikunja', herde: 'lama' },
};
const SONNE = new THREE.Vector3(-0.66, 0.62, 0.28).normalize();
const TAGLICHT = new THREE.Color('#fff0d8'),
  ABENDLICHT = new THREE.Color('#ff9a52'),
  MONDLICHT = new THREE.Color('#8fb0e0');
const kann = (z: Zustand, id: string): boolean => (z.wissen[id]?.kraft ?? 0) > 0;

/** Bauweise der Häuser, 0 Lager … 5 Beton und Glas */
function bauart(z: Zustand): number {
  if (z.bauten.includes('kraftwerk')) return 5;
  if (z.bauten.includes('fabrik')) return 4;
  if (!z.bauten.includes('dorf')) return 0;
  if (kann(z, 'kanalisation') || kann(z, 'eisen')) return 3;
  return kann(z, 'lehmziegel') || kann(z, 'kupfer') ? 2 : 1;
}
/** Dreiecke bis zu einer Höhe oder, bei Verlegtem, bis zu einem Anteil der Strecke */
function angefangen(g: THREE.BufferGeometry, anteil: number, strecke: boolean): THREE.BufferGeometry {
  const p = g.getAttribute('position'),
    n = p.count / 3,
    idx: number[] = [];
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!,
    bis = Math.max(0, min.y) + (max.y - Math.max(0, min.y)) * (0.06 + 0.86 * anteil);
  for (let i = 0; i < n; i++)
    if (strecke ? i / n < anteil : (p.getY(i * 3) + p.getY(i * 3 + 1) + p.getY(i * 3 + 2)) / 3 < bis)
      idx.push(i * 3, i * 3 + 1, i * 3 + 2);
  g.setIndex(idx);
  return g;
}

interface Steht {
  g: THREE.Group;
  raeder: { o: THREE.Object3D; achse: THREE.Vector3; tempo: number }[];
  wuchs: number;
  liegt: boolean;
}
interface Fuhre {
  id: string;
  o: THREE.Mesh;
  weg: P[];
  see: boolean;
  t: number;
  tempo: number;
}
interface Ziel {
  id: string;
  art: 'ort' | 'bau' | 'nachbar';
  p: THREE.Vector3;
  text: string;
  farbe?: string;
}

/** Alles, was zu einem bestimmten Tal gehört */
class Modell {
  readonly gruppe = new THREE.Group();
  readonly k: Karte;
  readonly boden: Boden;
  readonly wald: Wald;
  readonly felder: Felder;
  readonly haeuser: Haeuser;
  readonly leute: Leute;
  readonly nebel: Nebel;
  readonly bauten = new Map<BauId, Steht>();
  baustelle: { key: string; g: THREE.Group } | null = null;
  mauern: THREE.Mesh | null = null;
  readonly fuhren = new Map<string, Fuhre & { art: string }>();
  bahn: { teile: THREE.Mesh[]; weg: P[]; lang: number[]; t: number } | null = null;
  readonly wild: Schar;
  readonly herde: Schar;
  readonly wildmitte: P;
  readonly feuer: THREE.Group;
  readonly rauchfahnen = new THREE.Group();
  felderDa: Hindernis[] = [];
  /** feste Plätze für Figuren */
  readonly ufer: { x: number; z: number; dreh: number }[] = [];
  readonly waldrand: P[] = [];
  readonly welt: WeltId;
  readonly stoff = talStoff();

  constructor(welt: WeltId, u: Umfeld) {
    this.welt = welt;
    const k = (this.k = karte(welt)),
      hoch = u.stufe === 'hoch',
      tief = u.stufe === 'niedrig';
    this.boden = new Boden(k, hoch ? 170 : tief ? 96 : 130);
    const y = (x: number, z: number): number => this.boden.y(x, z);
    this.wald = new Wald(k, y, this.stoff, hoch ? 900 : tief ? 420 : 640);
    this.felder = new Felder(k, welt, y, this.stoff);
    this.haeuser = new Haeuser(k, welt, y, this.stoff);
    this.leute = new Leute(welt, this.stoff, (x, z) => this.boden.oben(x, z));
    this.nebel = new Nebel(
      WELTEN[welt].orte.map((o) => ({
        id: o.id,
        x: k.orte[o.id]![0],
        y: y(...k.orte[o.id]!),
        z: k.orte[o.id]![1],
      })),
      k.farben.dunst,
      uTal.uNacht,
    );
    this.wildmitte = this.suche();
    const schar = (art: Tierart, mitte: P, n: number, r: number, s: number, seed: number): Schar => {
      const l: Lage[] = [];
      for (let i = 0; i < n * 9 && l.length < n; i++) {
        const w = i * 2.4 + seed,
          q = r * Math.sqrt((i + 0.6) / (n * 1.6)),
          x = mitte[0] + Math.cos(w) * q,
          z = mitte[1] + Math.sin(w) * q * 0.8;
        if (y(x, z) < 0.08 || Math.hypot(x, z) > 9.4) continue;
        l.push({ x, y: y(x, z), z, dreh: seed + ((i * 1.7) % 1.9), s: s * (0.86 + ((i * 0.37) % 0.3)) });
      }
      return new Schar(tierform(art).fertig(), this.stoff, l);
    };
    const t = TIERE[welt];
    this.wild = schar(t.wild, this.wildmitte, 11, 1.7, 1.25, 0.6);
    this.herde = schar(t.herde, k.weide, 18, 1.5, t.herde === 'huhn' ? 1.3 : 1.15, 2.2);
    this.feuer = this.lagerfeuer();
    this.sucheUfer();
    this.sucheWaldrand();
    this.gruppe.add(
      this.boden.gruppe,
      this.wald.gruppe,
      this.felder.gruppe,
      this.haeuser.gruppe,
      this.leute.gruppe,
      this.nebel.punkte,
      this.wild.mesh,
      this.herde.mesh,
      this.feuer,
      this.rauchfahnen,
    );
  }
  /** Offenes Land weit vom Ort: dort steht das Wild */
  private suche(): P {
    const k = this.k,
      [dx, dz] = k.dorf;
    let best: P = k.weide,
      wert = -1e9;
    for (let i = 0; i < 400; i++) {
      const a = i * 2.39996,
        r = Math.sqrt(i / 400) * 8,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        h = k.hoehe(x, z);
      if (h < 0.16 || h > 1.1) continue;
      const d = Math.hypot(x - dx, z - dz),
        w = Math.hypot(x - k.weide[0], z - k.weide[1]);
      const flur = k.fluren.reduce((m, e) => Math.max(m, inEllipse(x, z, e)), 0);
      const v =
        Math.min(d, 6) * 0.5 +
        Math.min(w, 3.4) * 0.7 -
        k.wald(x, z) * 1.6 -
        flur * 5 -
        Math.abs(k.hoehe(x + 0.5, z) - h) * 5 +
        z * 0.14;
      if (v > wert) [best, wert] = [[x, z], v];
    }
    return best;
  }
  private sucheUfer(): void {
    const k = this.k,
      [dx, dz] = k.dorf,
      l: { x: number; z: number; dreh: number; d: number }[] = [];
    for (let r = 0.9; r < 7; r += 0.22)
      for (let a = 0; a < 6.283; a += 0.24 / r) {
        const x = dx + Math.cos(a) * r,
          z = dz + Math.sin(a) * r,
          h = k.hoehe(x, z);
        if (h < 0.05 || h > 0.24 || Math.hypot(x, z) > 9) continue;
        for (let w = 0; w < 6.283; w += 0.39)
          if (k.hoehe(x + Math.sin(w) * 0.45, z + Math.cos(w) * 0.45) < -0.06) {
            if (l.every((q) => Math.hypot(q.x - x, q.z - z) > 0.62))
              l.push({ x, z, dreh: w, d: r - z * 0.15 });
            break;
          }
      }
    l.sort((a, b) => a.d - b.d);
    this.ufer.push(...l.slice(0, 12));
  }
  private sucheWaldrand(): void {
    const k = this.k,
      [dx, dz] = k.dorf,
      l: { p: P; d: number }[] = [];
    for (let i = 0; i < 900; i++) {
      const a = i * 2.39996,
        r = 1.7 + (i / 900) * 5,
        x = dx + Math.cos(a) * r,
        z = dz + Math.sin(a) * r,
        h = k.hoehe(x, z);
      if (h < 0.12 || h > 1.5 || Math.hypot(x, z) > 9 || k.wald(x, z) < 0.3) continue;
      if (l.every((q) => Math.hypot(q.p[0] - x, q.p[1] - z) > 0.8)) l.push({ p: [x, z], d: r - z * 0.12 });
    }
    l.sort((a, b) => a.d - b.d);
    this.waldrand.push(...l.slice(0, 12).map((q) => q.p));
  }
  private lagerfeuer(): THREE.Group {
    const g = new THREE.Group(),
      k = new Klotz();
    for (let i = 0; i < 8; i++)
      k.kugel(
        [Math.cos(i * 0.785) * 0.12, 0.01, Math.sin(i * 0.785) * 0.12],
        0.032,
        '#6f6b64',
        [1, 0.8, 1],
        0,
      );
    for (let i = 0; i < 4; i++)
      k.stab([Math.cos(i * 1.57) * 0.09, 0.01, Math.sin(i * 1.57) * 0.09], [0, 0.07, 0], 0.014, '#4a3425', 4);
    for (const [x, z, h, f] of [
      [0, 0, 0.17, '#ff8a2a'],
      [0.03, 0.02, 0.12, '#ffc45a'],
      [-0.03, 0.01, 0.13, '#ff6a1f'],
    ] as const)
      k.form(new THREE.ConeGeometry(0.035, h, 5, 1), f, [x, 0.04 + h / 2, z], [0, 0, 0], 1, 1.8);
    const m = new THREE.Mesh(k.fertig(), this.stoff);
    m.castShadow = true;
    const r = rauch({ h: 1.3, r: 0.07, n: 16, deck: 0.22, tempo: 0.16, wind: 0.35 });
    r.position.y = 0.16;
    g.add(m, r);
    const [x, z] = this.k.dorf;
    g.position.set(x, this.k.hoehe(x, z), z);
    return g;
  }
  setzeHoehe(px: number): void {
    this.nebel.uB.value = px;
    this.gruppe.traverse((o) => {
      if (o instanceof THREE.Points && o !== this.nebel.punkte)
        (o.material as THREE.ShaderMaterial).uniforms.uB!.value = px;
    });
  }
  entsorge(): void {
    this.leute.entsorge();
    this.boden.entsorge();
    raeumeAb(this.gruppe);
    this.stoff.dispose();
  }
}

export class Tal implements Programm {
  readonly szene = new THREE.Scene();
  readonly kamera = new THREE.PerspectiveCamera(30, 1, 2, 170);
  private u: Umfeld;
  private halter: HTMLElement;
  private m: Modell | null = null;
  private z: Zustand | null = null;
  private opt: Anzeige | null = null;
  private saat = NaN;
  private sonne = new THREE.DirectionalLight('#fff0d8', 3);
  private nebelfarbe = new THREE.Fog('#c9c4b6', 200, 400);
  private b = 1;
  private h = 1;
  private weit = 34;
  private dreh = { a: 0, h: 0, na: 0, nh: 0 };
  private zoom = { ist: 1, soll: 1 };
  private ziel = { ist: new THREE.Vector3(0, -0.4, 0), soll: new THREE.Vector3(0, -0.4, 0) };
  private maus: { x: number; y: number } | null = null;
  /** ein Tag je Generation */
  private tag = { ist: 0, soll: 0 };
  private dunst = { ist: 0, soll: 0 };
  private rege = 1;
  private ziele: Ziel[] = [];
  private schilder = new Map<string, { el: HTMLElement; bis: number; b: number; h: number; fest: boolean }>();
  private bekannt = new Set<string>();
  private bilder = 0;

  constructor(u: Umfeld, halter: HTMLElement) {
    this.u = u;
    this.halter = halter;
    const s = this.sonne,
      c = s.shadow.camera,
      px = u.stufe === 'hoch' ? 3072 : u.stufe === 'mittel' ? 2048 : 1024;
    s.castShadow = true;
    s.shadow.mapSize.set(px, px);
    c.left = c.bottom = -11.5;
    c.right = c.top = 11.5;
    c.near = 10;
    c.far = 60;
    s.shadow.bias = -0.0006;
    s.shadow.normalBias = 0.025;
    s.shadow.radius = 2.5;
    u.renderer.shadowMap.autoUpdate = false;
    u.renderer.shadowMap.needsUpdate = true;
    this.szene.fog = this.nebelfarbe;
    this.szene.add(s, s.target);
  }

  /* ------------------------------------------------------------ Zustand abgleichen */
  zeige(z: Zustand, opt: Anzeige): void {
    const anders = !this.m || this.m.welt !== z.welt || this.saat !== z.saat,
      vorher = anders ? null : this.z;
    if (anders) {
      this.m?.entsorge();
      this.m?.gruppe.removeFromParent();
      this.m = new Modell(z.welt, this.u);
      this.saat = z.saat;
      this.szene.add(this.m.gruppe);
      const f = this.m.k.farben;
      this.szene.environment = himmelLicht(this.u.renderer, `tal:${z.welt}`, {
        zenit: f.himmel,
        horizont: f.dunst,
        boden: '#4a4438',
        sonne: '#ffffff',
        richtung: [SONNE.x, SONNE.y, SONNE.z],
        staerke: 0.4,
      });
      for (const s of this.schilder.values()) s.el.remove();
      this.schilder.clear();
      this.bekannt = new Set(z.orte);
      this.messe();
    }
    const m = this.m!,
      k = m.k,
      sofort = !vorher || this.u.ruhig,
      erst = !vorher;
    this.z = z;
    this.opt = opt;
    const art = bauart(z),
      farbe = epochenfarbe(tech(archivId(z.welt, juengste(z).id))!.epoche).roh;

    // Bauten
    for (const [b, s] of m.bauten)
      if (!z.bauten.includes(b)) {
        this.reisseAb(s.g);
        m.bauten.delete(b);
      }
    for (const b of z.bauten) if (!m.bauten.has(b)) m.bauten.set(b, this.baue(b, sofort));
    this.zeigeBaustelle(z);
    const belegt: Hindernis[] = [];
    for (const b of [...z.bauten, ...(z.baustelle ? [z.baustelle.id] : [])]) {
      const w = werk(b, z.welt);
      if (!w) continue;
      const [x, q] = bauplatz(k, b);
      belegt.push({ x, z: q, r: w.r });
    }
    // Häuser, Felder, Wald
    const n = Math.min(m.haeuser.groesst, Math.max(4, Math.round(5.2 * (z.menschen / 30) ** 0.64)));
    const frei =
      (l: readonly Hindernis[], rand: number) =>
      (x: number, q: number): boolean =>
        l.every((o) => Math.hypot(o.x - x, o.z - q) > o.r + rand);
    const tuerme =
      art === 5 ? Math.min(6, Math.floor(z.menschen / 1500) + (kann(z, 'transistor') ? 2 : 0)) : 0;
    const haus = m.haeuser.zeige(
      n,
      art,
      tuerme,
      frei(
        belegt.filter((o) => o.x !== k.dorf[0] || o.z !== k.dorf[1]),
        0.05,
      ),
      sofort,
    );
    belegt.push(...haus);
    const acker = kann(z, 'ackerbau')
      ? Math.round(m.felder.ebene * klemme((0.12 + z.plan.felder / 12) * (0.42 + (z.menschen / 900) ** 0.7)))
      : 0;
    m.felderDa = m.felder.zeige(
      acker,
      z.bauten.includes('terrassen') && kann(z, 'ackerbau') ? m.felder.haenge : 0,
      belegt,
      sofort,
    );
    this.zeigeMauern(z);
    const wege = [
      z.bauten.includes('strasse')
        ? Object.values(k.wege)
            .filter((w) => !w.see)
            .map((w) => abstand(w.p))
        : [],
      z.bauten.includes('bahn') ? [abstand(k.bahn)] : [],
      z.bauten.includes('wasserleitung') ? [abstand(k.leitung)] : [],
    ].flat();
    const ohneBaum = frei([...belegt, ...m.felderDa], 0.06);
    m.wald.zeige(z.wald, (x, q) => ohneBaum(x, q) && wege.every((f) => f(x, q) > 0.24), sofort);
    // Boden
    const da = WELTEN[z.welt].orte.filter((o) => z.orte.includes(o.id));
    m.boden.faerbe({
      wald: z.wald,
      boden: z.boden,
      salz: z.salz,
      trocken: z.ereignis?.id === 'duerre' || (z.marken.winter ?? 0) >= z.runde,
      platz: 0.95 + Math.sqrt(haus.length) * 0.31,
      orte: da.map((o) => ({ id: o.id, stoffe: o.stoffe })),
    });
    m.boden.hochwasser(z.ereignis?.id === 'flut');
    if (!vorher || vorher.schichten.length !== z.schichten.length)
      m.boden.schichten(
        z.schichten,
        (i) => epochenfarbe(tech(archivId(z.welt, KOENNEN[i]!.id))!.epoche).flint,
        !sofort,
      );
    m.nebel.zeige(new Set(z.orte), sofort);
    // Leben
    const kennt = kann(z, 'viehhaltung'),
      viele = kennt ? Math.min(m.herde.lagen.length, Math.max(3, z.plan.herden * 5)) : 0,
      wild = Math.round(z.wild * m.wild.lagen.length);
    m.herde.lagen.forEach((_, i) => m.herde.setze(i, i < viele, i * 0.05, sofort));
    m.wild.lagen.forEach((_, i) => m.wild.setze(i, i < wild, i * 0.05, sofort));
    m.feuer.visible = art < 4;
    const [dx, dz] = k.dorf,
      mitte = z.bauten.includes('dorf') ? 0.62 : 0;
    m.feuer.position.set(dx - mitte * 0.4, k.hoehe(dx - mitte * 0.4, dz + mitte), dz + mitte);
    this.verkehr(z, art, farbe);
    m.leute.zeige(z.plan, farbe, art, this.plaetze(z), freieHaende(z) - summe(z.plan), sofort);
    this.rauchen(haus, art);
    m.setzeHoehe(this.pixel);
    this.dunst.soll = klemme(1 - z.luft);
    if (erst) this.dunst.ist = this.dunst.soll;
    // Ein Tag vergeht, wenn eine Generation vorüber ist
    if (vorher && z.runde > vorher.runde && !this.u.ruhig)
      this.tag.soll = Math.min(this.tag.soll + 1, Math.floor(this.tag.ist) + 2);
    this.zieleListen(z, opt);
    for (const id of z.orte)
      if (!this.bekannt.has(id)) {
        this.bekannt.add(id);
        this.rufe(`ort:${id}`, 9);
      }
    this.rege = 1;
    this.u.renderer.shadowMap.needsUpdate = true;
    this.u.anstoss();
  }

  /** Gruppe entfernen; das gemeinsame Material bleibt */
  private reisseAb(g: THREE.Object3D): void {
    g.removeFromParent();
    g.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points)
        (o.geometry as THREE.BufferGeometry).dispose();
      if (o instanceof THREE.Points) (o.material as THREE.Material).dispose();
    });
  }
  private baue(b: BauId, sofort: boolean): Steht {
    const m = this.m!,
      { welt, k } = m,
      g = new THREE.Group();
    const y = (x: number, z: number): number => m.boden.y(x, z),
      o = (x: number, z: number): number => m.boden.oben(x, z);
    const s: Steht = { g, raeder: [], wuchs: sofort ? 1 : 0, liegt: false };
    const netz = (kl: Klotz): THREE.Mesh => {
      const x = new THREE.Mesh(kl.fertig(), m.stoff);
      x.castShadow = x.receiveShadow = true;
      return x;
    };
    const liegend = verlegt(b, k, welt, y, o);
    if (liegend) {
      s.liegt = true;
      if (!liegend.k.leer) g.add(netz(liegend.k));
    }
    const w = werk(b, welt);
    if (w) {
      const [x, z, d = 0] = bauplatz(k, b);
      g.position.set(x, Math.max(b === 'hafen' ? 0 : -0.1, y(x, z)), z);
      g.rotation.y = (d * Math.PI) / 180;
      g.add(netz(w.k));
      for (const r of w.dreh ?? []) {
        const e = netz(r.k);
        e.position.set(...r.ort);
        g.add(e);
        s.raeder.push({ o: e, achse: new THREE.Vector3(...r.achse), tempo: r.tempo });
      }
      for (const [i, f] of (w.rauch ?? []).entries()) {
        const e = rauch({
          h: f.h,
          r: f.r,
          n: 20,
          deck: f.deck ?? 0.3,
          tempo: 0.11,
          wind: 0.5,
          seed: 5 + i,
          ...(f.farbe ? { farbe: f.farbe } : {}),
        });
        e.position.set(...f.ort);
        g.add(e);
      }
    }
    if (b === 'kraftwerk') {
      const e = netz(leitungsmasten(k, y));
      const halter = new THREE.Group();
      halter.add(e);
      // Masten stehen im Gelände, nicht im Kraftwerk
      halter.position
        .copy(g.position)
        .negate()
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), -g.rotation.y);
      halter.rotation.y = -g.rotation.y;
      g.add(halter);
    }
    m.gruppe.add(g);
    if (b === 'bahn') this.legeBahn();
    return s;
  }
  private zeigeBaustelle(z: Zustand): void {
    const m = this.m!,
      b = z.baustelle,
      anteil = b ? klemme(b.stand / BAUTEN_NACH_ID.get(b.id)!.kosten) : 0,
      key = b ? `${b.id}|${Math.round(anteil * 24)}` : '';
    if ((m.baustelle?.key ?? '') === key) return;
    if (m.baustelle) this.reisseAb(m.baustelle.g);
    m.baustelle = null;
    if (!b) return;
    const g = new THREE.Group(),
      y = (x: number, q: number): number => m.boden.y(x, q);
    const lege = (geo: THREE.BufferGeometry): THREE.Mesh => {
      const e = new THREE.Mesh(geo, m.stoff);
      e.castShadow = e.receiveShadow = true;
      g.add(e);
      return e;
    };
    const l = verlegt(b.id, m.k, z.welt, y, (x, q) => m.boden.oben(x, q)),
      w = werk(b.id, z.welt);
    if (l && !l.k.leer) lege(angefangen(l.k.fertig(), Math.max(0.04, anteil), true));
    if (w) {
      const [x, q, d = 0] = bauplatz(m.k, b.id),
        geo = w.k.fertig();
      geo.computeBoundingBox();
      const { min, max } = geo.boundingBox!,
        H = Math.min(1.1, max.y * (0.25 + 0.8 * anteil) + 0.12);
      lege(angefangen(geo, anteil, false));
      const s = new Klotz(),
        ax = Math.max(0.3, (max.x - min.x) / 2 + 0.05),
        az = Math.max(0.26, (max.z - min.z) / 2 + 0.05),
        cx = (max.x + min.x) / 2,
        cz = (max.z + min.z) / 2;
      const nx = Math.max(2, Math.round(ax / 0.17));
      for (const sz of [-1, 1])
        for (let i = 0; i <= nx; i++)
          s.stab(
            [cx - ax + (2 * ax * i) / nx, -0.05, cz + sz * az],
            [cx - ax + (2 * ax * i) / nx, H, cz + sz * az],
            0.009,
            '#a88a5c',
            4,
          );
      for (let h = 0.2; h < H; h += 0.24)
        for (const sz of [-1, 1]) s.quader([cx, h, cz + sz * (az - 0.03)], [ax * 2, 0.012, 0.07], '#b99d6e');
      for (let i = 0; i < 4; i++)
        s.quader(
          [cx + ax + 0.2, i * 0.05 - 0.02, cz + 0.1],
          [0.2 - i * 0.03, 0.05, 0.16],
          i % 2 ? '#a8977c' : '#96866d',
        );
      lege(s.fertig());
      g.position.set(x, Math.max(b.id === 'hafen' ? 0 : -0.1, y(x, q)), q);
      g.rotation.y = (d * Math.PI) / 180;
    }
    m.gruppe.add(g);
    m.baustelle = { key, g };
  }
  private zeigeMauern(z: Zustand): void {
    const m = this.m!,
      an = z.bauten.includes('terrassen');
    if (an === !!m.mauern) return;
    if (m.mauern) {
      m.mauern.removeFromParent();
      m.mauern.geometry.dispose();
      m.mauern = null;
      return;
    }
    m.mauern = new THREE.Mesh(
      mauern(
        m.felder.orte.filter((o) => o.hang),
        (x, q) => m.boden.y(x, q),
        steinfarbe(z.welt),
      ).fertig(),
      m.stoff,
    );
    m.mauern.castShadow = m.mauern.receiveShadow = true;
    m.gruppe.add(m.mauern);
  }
  private legeBahn(): void {
    const m = this.m!,
      weg = kurve(m.k.bahn, 160).filter(([x, z]) => Math.hypot(x, z) < 9.9),
      lang = [0],
      zg = zug('#8a4a35');
    for (let i = 1; i < weg.length; i++)
      lang.push(lang[i - 1]! + Math.hypot(weg[i]![0] - weg[i - 1]![0], weg[i]![1] - weg[i - 1]![1]));
    const teile = [zg.lok, zg.wagen, zg.wagen, zg.wagen].map((g) => {
      const x = new THREE.Mesh(g, m.stoff);
      x.castShadow = true;
      m.gruppe.add(x);
      return x;
    });
    m.bahn = { teile, weg, lang, t: 0 };
  }
  private verkehr(z: Zustand, art: number, farbe: string): void {
    const m = this.m!;
    const land: Fahrzeug =
      art >= 5 && kann(z, 'verbrennungsmotor')
        ? 'laster'
        : kann(z, 'rad')
          ? 'wagen'
          : kann(z, 'viehhaltung')
            ? 'lasttier'
            : 'traeger';
    const see: Fahrzeug =
      kann(z, 'dampfmaschine') && z.bauten.includes('fabrik')
        ? 'dampfer'
        : kann(z, 'segel')
          ? 'segler'
          : 'boot';
    for (const [id, w] of Object.entries(m.k.wege)) {
      const an = !!z.nachbarn[id]?.handel,
        typ = w.see ? see : land,
        alt = m.fuhren.get(id);
      if (alt && (!an || alt.art !== typ)) {
        alt.o.removeFromParent();
        alt.o.geometry.dispose();
        m.fuhren.delete(id);
      }
      if (!an || m.fuhren.has(id)) continue;
      const o = new THREE.Mesh(fahrzeug(typ, farbe), m.stoff);
      o.castShadow = true;
      m.gruppe.add(o);
      m.fuhren.set(id, {
        id,
        art: typ,
        o,
        see: !!w.see,
        weg: kurve(w.p, 60).filter(([x, q]) => Math.hypot(x, q) < 9.8),
        t: alt?.t ?? m.fuhren.size * 0.37 + 0.2,
        tempo: typ === 'laster' ? 0.13 : typ === 'traeger' ? 0.05 : 0.066,
      });
    }
  }
  private rauchen(haus: readonly Hindernis[], art: number): void {
    const m = this.m!,
      g = m.rauchfahnen,
      soll = art < 1 ? 0 : Math.min(this.u.stufe === 'niedrig' ? 4 : 9, Math.floor(haus.length / 4)),
      key = `${soll}|${art}|${Math.floor(haus.length / 6)}`;
    if (g.userData.key === key) return;
    g.userData.key = key;
    for (const o of [...g.children]) this.reisseAb(o);
    const dunkel = art >= 4;
    for (let i = 0; i < soll; i++) {
      const h = haus[(i * 5 + 2) % haus.length]!,
        r = rauch({
          h: 0.9,
          r: 0.045,
          n: 9,
          deck: dunkel ? 0.3 : 0.2,
          farbe: dunkel ? '#6b6764' : '#b3aea4',
          tempo: 0.13,
          wind: 0.5,
          seed: i + 3,
        });
      r.position.set(h.x + 0.1, m.boden.y(h.x, h.z) + (art >= 4 ? 0.62 : 0.42), h.z);
      g.add(r);
    }
  }

  /** Wo welche Arbeit geschieht */
  private plaetze(z: Zustand): Orte {
    const m = this.m!,
      k = m.k,
      [dx, dz] = k.dorf;
    const um = (p: P, r: number, i: number, start = 0): { x: number; z: number; dreh: number } => {
      const w = start + i * 2.39996,
        q = r * (0.75 + 0.25 * ((i * 0.61) % 1)),
        x = p[0] + Math.cos(w) * q,
        y = p[1] + Math.sin(w) * q;
      return { x, z: y, dreh: Math.atan2(p[0] - x, p[1] - y) };
    };
    const bei = (b: BauId, i: number): { x: number; z: number; dreh: number } => {
      const [x, y] = bauplatz(k, b),
        r = werk(b, z.welt)?.r ?? 0.5,
        w = 1.1 + i * 0.5;
      return { x: x + Math.cos(w) * r, z: y + Math.sin(w) * r, dreh: w > 2 ? -0.4 : 0.5 };
    };
    const funde = WELTEN[z.welt].orte
      .filter((o) => z.orte.includes(o.id) && o.stoffe.length)
      .map((o) => k.orte[o.id]!);
    funde.sort((a, b) => Math.hypot(a[0] - dx, a[1] - dz) - Math.hypot(b[0] - dx, b[1] - dz));
    const fremd = WELTEN[z.welt].orte
      .filter((o) => !z.orte.includes(o.id))
      .sort((a, b) => a.weit - b.weit)
      .map((o) => k.orte[o.id]!);
    const wegE = Object.entries(k.wege).sort(
      (a, b) => Number(z.nachbarn[b[0]]?.handel ?? 0) - Number(z.nachbarn[a[0]]?.handel ?? 0),
    );
    const aufWeg = (i: number, t: number): { x: number; z: number; dreh: number } => {
      const w = wegE[i % wegE.length]![1],
        l = kurve(w.p, 40);
      let j = Math.round(t * 40);
      // übers Wasser geht niemand zu Fuß
      while (j > 1 && m.boden.y(...l[j]!) < 0.05) j--;
      const a = l[j]!,
        b = l[Math.min(40, j + 1)]!;
      return { x: a[0] + (i % 2 ? 0.16 : -0.16), z: a[1] + 0.12, dreh: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    };
    const trocken = (p: { x: number; z: number; dreh: number }): { x: number; z: number; dreh: number } => {
      for (let i = 0; i < 24 && m.boden.y(p.x, p.z) < 0.05; i++)
        p = { ...p, x: p.x + (dx - p.x) * 0.08, z: p.z + (dz - p.z) * 0.08 };
      return p;
    };
    return (rolle, i) => {
      switch (rolle) {
        case 'sammeln': {
          const p = m.waldrand[i % m.waldrand.length] ?? [dx + 2, dz + 1];
          return { x: p[0] + 0.24, z: p[1] + 0.3, dreh: i * 1.7 };
        }
        case 'jagen': {
          const p = um(m.wildmitte, 1.75, i, 2.2);
          return trocken(p);
        }
        case 'fischen':
          return m.ufer[(i * 2) % Math.max(1, m.ufer.length)] ?? um([dx, dz], 2, i);
        case 'felder': {
          const l = m.felderDa,
            f = l.length ? l[(i * 5 + 1) % l.length]! : { x: k.fluren[0]![0], z: k.fluren[0]![1] };
          return { x: f.x + 0.12, z: f.z + 0.05, dreh: 0.8 + i };
        }
        case 'herden':
          return trocken(um(k.weide, 1.25, i, 0.9));
        case 'rohstoffe': {
          const p = funde[i % Math.max(1, funde.length)];
          return p ? trocken(um(p, 0.42 + 0.2 * Math.floor(i / funde.length), i, 0.7)) : um([dx, dz], 2.2, i);
        }
        case 'handwerk':
          return i % 2 && z.bauten.includes('fabrik')
            ? bei('fabrik', i)
            : i % 2 && z.bauten.includes('ofenplatz')
              ? bei('ofenplatz', i)
              : um([dx, dz], 0.72, i, 0.5);
        case 'bauen':
          if (z.baustelle && werk(z.baustelle.id, z.welt)) return bei(z.baustelle.id, i);
          return z.baustelle ? aufWeg(i, 0.2 + i * 0.1) : um([dx, dz], 1.5, i, 4);
        case 'versuchen': {
          const b = (['labor', 'akademie'] as const).find((q) => z.bauten.includes(q));
          return b ? bei(b, i) : um([dx + 0.2, dz + 0.5], 0.6, i, 1.4);
        }
        case 'lehren': {
          const b = (['akademie', 'schule'] as const).find((q) => z.bauten.includes(q));
          return b && i % 2 === 0 ? bei(b, i) : um([dx, dz], 0.66, i, 3.4);
        }
        case 'erkunden': {
          const p = fremd[i % Math.max(1, fremd.length)];
          if (!p) return trocken(aufWeg(i + 1, 0.75));
          const d = Math.hypot(p[0] - dx, p[1] - dz) || 1,
            t = Math.max(0.35, 1 - 1.15 / d);
          return trocken({
            x: dx + (p[0] - dx) * t + i * 0.12,
            z: dz + (p[1] - dz) * t,
            dreh: Math.atan2(p[0] - dx, p[1] - dz),
          });
        }
        case 'handel':
          return trocken(aufWeg(i, 0.34 + (i % 3) * 0.1));
        default:
          return um([m.feuer.position.x, m.feuer.position.z], 0.36, i, 0.3);
      }
    };
  }

  /* ------------------------------------------------------------------- Schilder */
  private zieleListen(z: Zustand, opt: Anzeige): void {
    const m = this.m!,
      k = m.k,
      l: Ziel[] = [];
    for (const o of WELTEN[z.welt].orte) {
      if (!z.orte.includes(o.id)) continue;
      const [x, q] = k.orte[o.id]!,
        s = o.stoffe[0];
      l.push({
        id: `ort:${o.id}`,
        art: 'ort',
        p: new THREE.Vector3(x, Math.max(0, m.boden.y(x, q)) + 0.12, q),
        text: opt.namen(o.id),
        ...(s ? { farbe: STOFFFARBE[s] } : {}),
      });
    }
    for (const b of z.bauten) {
      const w = werk(b, z.welt);
      if (!w) continue;
      const [x, q] = bauplatz(k, b);
      l.push({
        id: `bau:${b}`,
        art: 'bau',
        p: new THREE.Vector3(x, Math.max(0, m.boden.y(x, q)) + 0.55, q),
        text: opt.bau(b),
      });
    }
    for (const [id, w] of Object.entries(k.wege)) {
      if (!z.nachbarn[id]?.entdeckt) continue;
      const p = kurve(w.p, 30)
        .filter(([x, q]) => Math.hypot(x, q) < 9.6)
        .at(-1)!;
      l.push({
        id: `nachbar:${id}`,
        art: 'nachbar',
        p: new THREE.Vector3(p[0], Math.max(0, m.boden.y(...p)) + 0.15, p[1]),
        text: opt.nachbar(id),
      });
    }
    this.ziele = l;
    for (const [id, s] of this.schilder) {
      const g = l.find((q) => q.id === id);
      if (g) s.el.lastElementChild!.textContent = g.text;
      else {
        s.el.remove();
        this.schilder.delete(id);
      }
    }
    if (opt.probe) for (const g of l) if (g.art === 'ort') this.rufe(g.id, Infinity);
    for (const s of this.schilder.values()) s.fest = opt.probe;
  }
  /** Schild zeigen, `dauer` in Sekunden */
  private rufe(id: string, dauer: number): void {
    const g = this.ziele.find((q) => q.id === id);
    if (!g) return;
    let s = this.schilder.get(id);
    if (!s) {
      const el = document.createElement('span'),
        i = document.createElement('i'),
        b = document.createElement('b');
      el.dataset.schild = g.art;
      if (g.farbe) i.style.background = g.farbe;
      b.textContent = g.text;
      if (g.farbe) el.append(i);
      el.append(b);
      this.halter.append(el);
      s = { el, bis: 0, b: el.offsetWidth, h: el.offsetHeight, fest: false };
      this.schilder.set(id, s);
    }
    s.bis = Math.max(s.bis, performance.now() + dauer * 1000);
    this.u.anstoss();
  }
  private legeSchilder(): void {
    const jetzt = performance.now(),
      v = new THREE.Vector3(),
      belegt: [number, number, number, number][] = [];
    const l = [...this.schilder]
      .map(([id, s]) => ({ s, g: this.ziele.find((q) => q.id === id)!, id }))
      .filter((q) => q.g);
    const k = l.map((q) => {
      v.copy(q.g.p).project(this.kamera);
      return { ...q, x: ((v.x + 1) / 2) * this.b, y: ((1 - v.y) / 2) * this.h };
    });
    k.sort((a, b) => b.y - a.y);
    const oben = this.rand.kopf + 2,
      passt = (r: [number, number, number, number]): boolean =>
        r[0] > 2 &&
        r[2] < this.b - 2 &&
        r[1] > oben &&
        belegt.every((o) => r[2] < o[0] || r[0] > o[2] || r[3] < o[1] || r[1] > o[3]);
    for (const { s, x, y, id } of k) {
      if (s.bis < jetzt) {
        s.el.remove();
        this.schilder.delete(id);
        continue;
      }
      const { b, h } = s;
      const wahl: [number, number][] = [
        [x - b / 2, y - h - 11],
        [x + 9, y - h / 2],
        [x - b - 9, y - h / 2],
        [x - b / 2, y + 9],
        [x - b / 2, y - h * 2 - 14],
      ];
      const p =
        wahl.find(([l1, t1]) => passt([l1, t1, l1 + b, t1 + h])) ??
        (s.fest ? null : [klemme(x - b / 2, 4, this.b - b - 4), Math.max(oben, y - h - 11)]);
      s.el.style.opacity = p ? '1' : '0';
      if (!p) continue;
      belegt.push([p[0]!, p[1]!, p[0]! + b, p[1]! + h]);
      s.el.style.transform = `translate(${Math.round(p[0]!)}px, ${Math.round(p[1]!)}px)`;
    }
  }
  zeiger(cx: number, cy: number): void {
    if (cx < 0) {
      this.maus = null;
      return;
    }
    const r = this.halter.getBoundingClientRect(),
      x = cx - r.left,
      y = cy - r.top,
      v = new THREE.Vector3();
    this.maus = { x, y };
    if (!this.z || this.opt?.probe) return;
    let best = '',
      weit = 34;
    for (const g of this.ziele) {
      v.copy(g.p).project(this.kamera);
      const d = Math.hypot(((v.x + 1) / 2) * this.b - x, ((1 - v.y) / 2) * this.h - y);
      if (d < weit) [best, weit] = [g.id, d];
    }
    if (best) {
      const jetzt = performance.now();
      for (const [id, s] of this.schilder)
        if (id !== best && s.bis < jetzt + 2300) s.bis = Math.min(s.bis, jetzt);
      this.rufe(best, 2.2);
      setTimeout(this.u.anstoss, 2300);
    }
  }

  /* --------------------------------------------------------------------- Kamera */
  private rand = { oben: 0, unten: 0, kopf: 0 };
  /** Pixel je Einheit im Abstand 1, für Punktgrößen */
  private get pixel(): number {
    return this.h * this.u.renderer.getPixelRatio() * 1.866;
  }
  private messe(): void {
    const e = this.halter.parentElement,
      hoch = (s: string): number => (e?.querySelector(s) as HTMLElement | null)?.offsetHeight ?? 0;
    const kopf = hoch('[data-kopf]');
    this.rand = { oben: kopf * (this.b < 700 ? 0.7 : 0.72), unten: hoch('[data-fuss]'), kopf };
    const { oben, unten } = this.rand,
      frei = Math.max(60, this.h - oben - unten),
      t = 2 * Math.tan(Math.PI / 12);
    this.kamera.aspect = this.b / this.h;
    this.kamera.setViewOffset(this.b, this.h, 0, (unten - oben) / 2, this.b, this.h);
    const hoehe = 15.2 / (t * (frei / this.h)),
      breite = 21 / (t * this.kamera.aspect) / 0.96;
    this.weit = Math.min(Math.max(hoehe, breite, 27), hoehe * 1.5);
    this.kamera.updateProjectionMatrix();
    this.m?.setzeHoehe(this.pixel);
  }
  groesse(b: number, h: number): void {
    this.b = b;
    this.h = h;
    this.messe();
  }
  /** Nach einem Wechsel des Layouts: Die Kopfleiste hat dann eine andere Höhe */
  neuVermessen(): void {
    this.messe();
    this.u.anstoss();
  }
  drehe(dx: number, dy: number): void {
    this.dreh.na -= dx * 0.006;
    this.dreh.nh = klemme(this.dreh.nh + dy * 0.004, -0.42, 0.72);
    this.u.anstoss();
  }
  naeher(f: number): void {
    const alt = this.zoom.soll,
      neu = klemme(alt * f, 0.26, 1.12),
      g = this.ziel.soll;
    if (neu < alt) {
      // zum Punkt unter dem Zeiger, sonst zum Ort
      const p = this.maus
        ? this.unter(this.maus.x, this.maus.y)
        : this.m
          ? new THREE.Vector3(this.m.k.dorf[0], 0.3, this.m.k.dorf[1])
          : null;
      if (p && Math.hypot(p.x, p.z) < 10.5) g.lerp(p, 1 - neu / alt);
    } else if (alt < 1) g.lerp(new THREE.Vector3(0, -0.4, 0), klemme((neu - alt) / Math.max(0.01, 1 - alt)));
    this.zoom.soll = neu;
    this.u.anstoss();
  }
  private unter(x: number, y: number): THREE.Vector3 | null {
    const s = new THREE.Raycaster();
    s.setFromCamera(new THREE.Vector2((x / this.b) * 2 - 1, 1 - (y / this.h) * 2), this.kamera);
    return s.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4), new THREE.Vector3());
  }

  abstand(): number {
    return this.rege > 0 ? 0 : 33;
  }

  takt(dt: number, t: number): boolean {
    const m = this.m,
      z = this.z;
    if (!m || !z) return false;
    uZeit.value = t;
    // Ohne Grafikchip bleibt das Bild stehen, solange sich nichts ändert
    const ruhig = this.u.ruhig || this.u.stufe === 'niedrig';
    // Kamera
    const d = this.dreh,
      v = this.zoom,
      w = this.ziel;
    d.a = daempfe(d.a, d.na, 8, dt);
    d.h = daempfe(d.h, d.nh, 8, dt);
    v.ist = daempfe(v.ist, v.soll, 7, dt);
    w.ist.lerp(w.soll, 1 - Math.exp(-7 * dt));
    const faehrt =
      Math.abs(d.na - d.a) +
        Math.abs(d.nh - d.h) +
        Math.abs(v.ist - v.soll) +
        w.ist.distanceTo(w.soll) * 0.1 >
      0.002;
    const az = m.k.azimut + d.a,
      ho = klemme(0.62 + d.h - (1 - v.ist) * 0.16, 0.12, 1.35),
      ab = this.weit * v.ist;
    this.kamera.position
      .set(Math.sin(az) * Math.cos(ho), Math.sin(ho), Math.cos(az) * Math.cos(ho))
      .multiplyScalar(ab)
      .add(w.ist);
    this.kamera.lookAt(w.ist);
    this.kamera.near = Math.max(0.5, ab - 16);
    this.kamera.updateProjectionMatrix();
    this.kamera.updateMatrixWorld();

    // Tag und Nacht
    const g = this.tag;
    let geht = false;
    if (g.ist < g.soll) {
      g.ist = Math.min(g.soll, g.ist + dt * (g.soll - g.ist > 1 ? 0.95 : 0.46));
      geht = true;
    }
    const f = g.ist % 1,
      nacht = sanft(klemme((f - 0.22) / 0.2)) * (1 - sanft(klemme((f - 0.64) / 0.2)));
    uTal.uNacht.value = nacht;
    const abend = f < 0.5 ? sanft(f / 0.3) * (1 - nacht) : sanft((1 - f) / 0.3) * (1 - nacht);
    const winkel = f < 0.45 ? f * 1.5 : f > 0.62 ? (f - 1) * 1.7 : 0;
    this.sonne.color
      .copy(TAGLICHT)
      .lerp(ABENDLICHT, abend * 0.75)
      .lerp(MONDLICHT, nacht);
    this.sonne.intensity = 3.3 * (1 - nacht * 0.78);
    this.sonne.position
      .copy(SONNE)
      .applyAxisAngle(new THREE.Vector3(0, 0, 1), winkel)
      .normalize();
    if (this.sonne.position.y < 0.24) this.sonne.position.y = 0.24;
    this.sonne.position.normalize().multiplyScalar(32);
    this.szene.environmentIntensity = 0.62 * (1 - nacht * 0.62);
    // Dunst aus Schloten und Herden
    const q = this.dunst;
    q.ist = daempfe(q.ist, q.soll, 1.4, dt);
    this.nebelfarbe.near = ab - 12 + (1 - q.ist) * 60;
    this.nebelfarbe.far = ab + 26 + (1 - q.ist) * 260;
    this.nebelfarbe.color.set('#b9ad99').multiplyScalar(1 - nacht * 0.85);

    // Wachsen und Vergehen
    let rege = m.wald.takt(dt);
    rege = m.felder.takt(dt) || rege;
    rege = m.haeuser.takt(dt) || rege;
    rege = m.wild.takt(dt) || rege;
    rege = m.herde.takt(dt) || rege;
    const boden = m.boden.takt(dt),
      dampf = m.nebel.takt(dt);
    for (const s of m.bauten.values()) {
      if (s.wuchs < 1) {
        s.wuchs = Math.min(1, s.wuchs + dt * 0.8);
        const e = sanft(s.wuchs);
        if (s.liegt) s.g.position.y = -0.06 * (1 - e);
        else s.g.scale.set(1, Math.max(0.02, e), 1);
        rege = true;
      }
      if (!ruhig) for (const r of s.raeder) r.o.rotateOnAxis(r.achse, r.tempo * dt);
    }
    const laeuft = m.leute.takt(dt, t, ruhig);
    this.fahre(dt, ruhig);

    this.rege = rege || laeuft || geht || faehrt || boden || dampf ? 1 : this.rege - 1;
    this.bilder++;
    if (rege || geht || laeuft || this.rege === 0 || this.bilder % 12 === 0)
      this.u.renderer.shadowMap.needsUpdate = true;
    if (this.schilder.size) this.legeSchilder();
    return !ruhig || this.rege > 0;
  }
  private fahre(dt: number, ruhig: boolean): void {
    const m = this.m!;
    for (const f of m.fuhren.values()) {
      if (!ruhig) f.t = (f.t + dt * f.tempo) % 2;
      const hin = f.t < 1,
        s = hin ? f.t : 2 - f.t,
        n = f.weg.length - 1,
        i = Math.min(n - 1, Math.floor(s * n)),
        u = s * n - i;
      const a = f.weg[i]!,
        b = f.weg[i + 1]!,
        x = a[0] + (b[0] - a[0]) * u,
        z = a[1] + (b[1] - a[1]) * u;
      f.o.position.set(x, f.see ? 0.01 : m.boden.oben(x, z) + 0.01, z);
      f.o.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]) + (hin ? 0 : Math.PI);
      // am Rand des Tals tauchen sie auf und unter
      f.o.scale.setScalar(Math.max(0.001, sanft((1 - s) / 0.05) * sanft(s / 0.05)));
    }
    const b = m.bahn;
    if (b) {
      const L = b.lang.at(-1)!;
      if (!ruhig) b.t = (b.t + dt * 0.9) % (2 * L + 6);
      const hin = b.t < L + 3,
        kopf = hin ? b.t : 2 * L + 6 - b.t;
      b.teile.forEach((o, i) => {
        const s = kopf - (hin ? i : 3 - i) * 0.41;
        o.visible = s > 0.02 && s < L - 0.02;
        if (!o.visible) return;
        let j = b.lang.findIndex((q) => q > s) - 1;
        if (j < 0) j = 0;
        const [p, r] = [b.weg[j]!, b.weg[Math.min(b.weg.length - 1, j + 1)]!],
          u = (s - b.lang[j]!) / Math.max(1e-4, b.lang[Math.min(b.weg.length - 1, j + 1)]! - b.lang[j]!);
        const x = p[0] + (r[0] - p[0]) * u,
          z = p[1] + (r[1] - p[1]) * u;
        o.position.set(x, m.boden.oben(x, z) + 0.045, z);
        o.rotation.y = -Math.atan2(r[1] - p[1], r[0] - p[0]);
      });
    }
  }

  entsorge(): void {
    for (const s of this.schilder.values()) s.el.remove();
    this.schilder.clear();
    this.m?.entsorge();
    this.m = null;
  }
}
