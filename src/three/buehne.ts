import { klemme } from '../core/zahlen.ts';
import * as THREE from 'three';
import { ruhe } from '../app/umwelt.ts';
import { useFeldbuch } from '../core/feldbuch.ts';
import { setzeFein, uZeit } from './stoff.ts';

/**
 * Bühne: ein Canvas, ein Renderer, ein Programm. Gezeichnet wird nur auf Bedarf, die
 * Auflösung passt sich der gemessenen Bildzeit an, und ohne WebGL gibt `erstelle` null zurück.
 */
export type Stufe = 'hoch' | 'mittel' | 'niedrig';

export interface Programm {
  szene: THREE.Scene;
  kamera: THREE.Camera;
  /** Ein Zeitschritt. Rückgabe `true`: Es bewegt sich noch etwas, bitte weiterzeichnen. */
  takt?(dt: number, t: number): boolean | void;
  groesse?(breite: number, hoehe: number): void;
  /** Mindestabstand zweier Bilder in ms, damit ruhige Szenen Strom sparen */
  abstand?(): number;
  /** eigener Zeichenweg, z. B. für mehrere Durchgänge */
  zeichne?(renderer: THREE.WebGLRenderer): void;
  entsorge?(): void;
}

export interface Umfeld {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  stufe: Stufe;
  ruhig: boolean;
  /** Bittet um ein neues Bild. */
  anstoss(): void;
}

/** Vorab prüfen, statt three.js scheitern zu lassen: So bleibt es ohne Grafik bei einem ruhigen Hinweis */
let webgl: boolean | undefined;
function kannWebgl(): boolean {
  if (webgl === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2');
    webgl = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return webgl;
}

let softwareRenderer: boolean | undefined;
function istSoftware(gl: WebGL2RenderingContext | WebGLRenderingContext): boolean {
  if (softwareRenderer !== undefined) return softwareRenderer;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  softwareRenderer = /swiftshader|llvmpipe|software|basic render/i.test(name);
  return softwareRenderer;
}

function waehleStufe(r: THREE.WebGLRenderer): Stufe {
  const wahl = useFeldbuch.getState().einstellungen.qualitaet;
  if (wahl !== 'auto') return wahl;
  if (istSoftware(r.getContext())) return 'niedrig';
  const klein = Math.min(window.screen.width, window.screen.height) < 700;
  const kerne = navigator.hardwareConcurrency || 4;
  return klein || kerne <= 4 ? 'mittel' : 'hoch';
}

/**
 * Übersetzt alle Grafikprogramme einer Szene, ohne die Seite anzuhalten. Treiber brauchen dafür beim ersten
 * Mal mitunter Sekunden; erst danach gelingt das erste Bild ohne Stocken.
 */
export async function waerme(
  r: THREE.WebGLRenderer,
  szene: THREE.Object3D,
  kamera: THREE.Camera,
): Promise<void> {
  r.compile(szene, kamera);
  const gl = r.getContext(),
    programme = (): Grafikprogramm[] => (r.info.programs ?? []) as unknown as Grafikprogramm[];
  const parallel = !!gl.getExtension('KHR_parallel_shader_compile'),
    bis = performance.now() + 20_000;
  // Eine Marke im Befehlsstrom: Ist sie erreicht, sind auch die Umgebungskarten davor fertig gerechnet
  const marke = 'fenceSync' in gl ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
  gl.flush();
  const beschaeftigt = (): boolean =>
    (parallel && programme().some((p) => !p.isReady())) ||
    (!!marke &&
      (gl as WebGL2RenderingContext).getSyncParameter(marke, (gl as WebGL2RenderingContext).SYNC_STATUS) !==
        (gl as WebGL2RenderingContext).SIGNALED);
  while (!gl.isContextLost() && beschaeftigt() && performance.now() < bis)
    await new Promise((f) => setTimeout(f, 16));
  if (marke) (gl as WebGL2RenderingContext).deleteSync(marke);
  // Die erste Frage nach den Eingängen eines Programms wartet auf den Treiber. Einzeln gestellt, mit Pausen
  // für die Seite, friert nichts ein; im ersten Bild kämen alle auf einmal.
  let seit = performance.now();
  for (const p of [...programme()]) {
    if (gl.isContextLost()) return;
    p.getUniforms();
    p.getAttributes();
    if (performance.now() - seit < 12) continue;
    await new Promise((f) => setTimeout(f, 0));
    seit = performance.now();
  }
}
interface Grafikprogramm {
  isReady(): boolean;
  getUniforms(): unknown;
  getAttributes(): unknown;
}

const DPR: Record<Stufe, number> = { hoch: 2, mittel: 1.6, niedrig: 1 };

export class Buehne {
  readonly renderer: THREE.WebGLRenderer;
  readonly stufe: Stufe;
  private programm: Programm | null = null;
  private raf = 0;
  private zuletzt = 0;
  private uhr = 0;
  private sichtbar = true;
  private skala = 1;
  private zeiten: number[] = [];
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private verloren = false;
  private angehalten = false;
  /** Erst wenn alle Grafikprogramme übersetzt sind, wird gezeichnet */
  private warm = false;

  /**
   * Erstellt die Bühne einen Takt später und gibt eine Aufräumfunktion zurück. So bleibt ein
   * Canvas brauchbar, dessen Komponente kurz ab- und wieder eingehängt wird (StrictMode).
   */
  static bald(canvas: HTMLCanvasElement, dann: (b: Buehne | null) => void): () => void {
    let b: Buehne | null = null;
    const h = setTimeout(() => dann((b = Buehne.erstelle(canvas))), 0);
    return () => {
      clearTimeout(h);
      b?.entsorge();
    };
  }
  static erstelle(canvas: HTMLCanvasElement): Buehne | null {
    if (!kannWebgl()) return null;
    try {
      return new Buehne(canvas);
    } catch (e) {
      console.warn('WebGL nicht verfügbar', e);
      return null;
    }
  }

  private readonly canvas: HTMLCanvasElement;
  private druckbild: HTMLCanvasElement | null = null;
  private constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    // Fehlerprotokolle abzufragen hält die Seite an, bis der Treiber fertig ist
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.stufe = waehleStufe(this.renderer);
    setzeFein(this.stufe !== 'niedrig');
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    // Schauplätze lassen Bewegtes hinter einem Tor verschwinden
    this.renderer.localClippingEnabled = true;
    this.renderer.setClearColor(0x000000, 0);
    if (this.stufe === 'niedrig' && istSoftware(this.renderer.getContext())) this.skala = 0.8;
    this.ro = new ResizeObserver(() => this.messe());
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => {
      this.sichtbar = !!e?.isIntersecting;
      if (this.sichtbar) this.anstoss();
    });
    this.io.observe(canvas);
    document.addEventListener('visibilitychange', this.anstoss);
    canvas.addEventListener('webglcontextlost', this.beiVerlust);
    canvas.addEventListener('webglcontextrestored', this.beiRueckkehr);
    window.addEventListener('beforeprint', this.vorDruck);
    window.addEventListener('afterprint', this.nachDruck);
  }

  private beiVerlust = (e: Event): void => {
    e.preventDefault();
    this.verloren = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  };
  private beiRueckkehr = (): void => {
    this.verloren = false;
    this.anstoss();
  };

  /** Ein WebGL-Bild ist nach dem Zeigen verloren. Vor dem Drucken wandert es in ein gewöhnliches Canvas daneben. */
  private vorDruck = (): void => {
    if (!this.programm || !this.warm || this.verloren) return;
    this.nachDruck();
    this.zeichne();
    const k = document.createElement('canvas');
    k.className = 'druckbild';
    k.width = this.canvas.width;
    k.height = this.canvas.height;
    k.getContext('2d')!.drawImage(this.canvas, 0, 0);
    this.canvas.after(k);
    this.druckbild = k;
    this.canvas
      .closest<HTMLElement>('.bildgrund')
      ?.style.setProperty('--druckbreite', `${k.width / Math.max(1, k.height)}`);
  };
  private nachDruck = (): void => {
    this.druckbild?.remove();
    this.druckbild = null;
  };

  get umfeld(): Umfeld {
    return {
      renderer: this.renderer,
      canvas: this.canvas,
      stufe: this.stufe,
      ruhig: ruhe(),
      anstoss: this.anstoss,
    };
  }

  /** Wechselt das Programm; `dann` meldet, dass das erste Bild bereitsteht */
  setze(p: Programm | null, dann?: () => void): void {
    this.programm?.entsorge?.();
    this.programm = p;
    this.uhr = 0;
    this.zeiten.length = 0;
    this.warm = false;
    this.messe();
    if (p)
      void waerme(this.renderer, p.szene, p.kamera).then(() => {
        if (this.programm !== p) return;
        this.warm = true;
        this.anstoss();
        dann?.();
      });
  }

  halte(an: boolean): void {
    this.angehalten = an;
    if (!an) this.anstoss();
  }

  private messe(): void {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, DPR[this.stufe]) * this.skala;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const k = this.programm?.kamera;
    if (k instanceof THREE.PerspectiveCamera) {
      k.aspect = w / h;
      k.updateProjectionMatrix();
    }
    this.programm?.groesse?.(w, h);
    // Sofort zeichnen: Eine Größenänderung leert das Canvas und würde sonst flackern
    if (this.programm && this.warm && !this.verloren) this.zeichne();
  }

  anstoss = (): void => {
    if (
      this.raf ||
      !this.programm ||
      !this.warm ||
      this.verloren ||
      this.angehalten ||
      !this.sichtbar ||
      document.hidden
    )
      return;
    this.raf = requestAnimationFrame(this.schritt);
  };

  private zeichne(): void {
    const p = this.programm!;
    if (p.zeichne) p.zeichne(this.renderer);
    else this.renderer.render(p.szene, p.kamera);
  }

  private schritt = (jetzt: number): void => {
    this.raf = 0;
    const p = this.programm;
    if (!p) return;
    const roh = this.zuletzt ? jetzt - this.zuletzt : 16,
      pause = p.abstand?.() ?? 0;
    if (this.zuletzt && roh < pause - 4) return this.anstoss();
    const dt = Math.min(roh / 1000, 0.05);
    this.uhr += dt;
    uZeit.value = this.uhr;
    const weiter = p.takt?.(dt, this.uhr) === true;
    this.zeichne();
    if (weiter) {
      this.zuletzt = jetzt;
      if (!pause) this.passeAn(roh);
      this.anstoss();
    } else {
      this.zuletzt = 0;
    }
  };

  /** Bildzeit über 24 Bilder mitteln und die Auflösung in groben Schritten nachführen */
  private passeAn(ms: number): void {
    if (ms > 400) return;
    this.zeiten.push(ms);
    if (this.zeiten.length < 24) return;
    const mitte = this.zeiten.sort((a, b) => a - b)[12]!;
    this.zeiten = [];
    const vorher = this.skala;
    if (mitte > 30 && this.skala > 0.5) this.skala = Math.max(0.5, this.skala * 0.82);
    else if (mitte < 13 && this.skala < 1) this.skala = Math.min(1, this.skala * 1.12);
    if (vorher !== this.skala) this.messe();
  }

  entsorge(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ro.disconnect();
    this.io.disconnect();
    document.removeEventListener('visibilitychange', this.anstoss);
    window.removeEventListener('beforeprint', this.vorDruck);
    window.removeEventListener('afterprint', this.nachDruck);
    this.nachDruck();
    this.canvas.removeEventListener('webglcontextlost', this.beiVerlust);
    this.canvas.removeEventListener('webglcontextrestored', this.beiRueckkehr);
    this.programm?.entsorge?.();
    this.programm = null;
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

/** Gibt Geometrien und Materialien eines Teilbaums frei. */
export function raeumeAb(o: THREE.Object3D): void {
  o.traverse((x) => {
    if (x instanceof THREE.Mesh || x instanceof THREE.Points || x instanceof THREE.Line) {
      (x.geometry as THREE.BufferGeometry).dispose();
      const m = x.material as THREE.Material | THREE.Material[];
      for (const y of Array.isArray(m) ? m : [m]) y.dispose();
    }
    if (x instanceof THREE.InstancedMesh) x.dispose();
  });
}

/** Weiche Annäherung, unabhängig von der Bildrate */
export const daempfe = (von: number, nach: number, tempo: number, dt: number): number =>
  nach + (von - nach) * Math.exp(-tempo * dt);

export const sanft = (x: number): number => {
  const t = klemme(x);
  return t * t * (3 - 2 * t);
};
export { klemme };
