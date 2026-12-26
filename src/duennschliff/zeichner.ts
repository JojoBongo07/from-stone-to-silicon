import { interferenzLUT } from '../design/interferenz.ts';
import { FRAGMENT, GMAX, VERTEX } from './shader.ts';

export interface SchliffZustand {
  kanten: Float32Array;
  phi: number;
  hochkant: boolean;
  skala: number;
  /** Helligkeit je Schicht (Hervorhebung) */
  hell: Float32Array;
  wellen: number;
}

/** Zeichnet den Dünnschliff in ein Canvas. Zeichnet nur auf Anforderung, nie im Leerlauf. */
export class SchliffZeichner {
  private readonly gl: WebGL2RenderingContext;
  private prog?: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private tex?: WebGLTexture | null;

  static erstelle(canvas: HTMLCanvasElement): SchliffZeichner | null {
    try {
      const gl = canvas.getContext('webgl2', {
        antialias: false,
        alpha: false,
        powerPreference: 'low-power',
      });
      if (!gl) return null;
      const z = new SchliffZeichner(gl);
      return z.baue() ? z : null;
    } catch {
      return null;
    }
  }
  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
  }

  baue(): boolean {
    const gl = this.gl;
    const compile = (type: number, src: string): WebGLShader | null => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('Dünnschliff:', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const v = compile(gl.VERTEX_SHADER, VERTEX);
    const f = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const p = gl.createProgram();
    if (!v || !f || !p) return false;
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    this.prog = p;
    for (const n of ['R', 'phi', 'portrait', 'skala', 'wellen', 'lut', 'edge', 'gmax', 'hell'])
      this.u[n] = gl.getUniformLocation(p, n);
    const lut = interferenzLUT(512);
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    // 16 Bit Fließkomma, damit dunkle Graustufen erster Ordnung nicht abreißen
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 512, 1, 0, gl.RGBA, gl.FLOAT, lut);
    for (const [k, w] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, k, w);
    return true;
  }

  zeichne(z: SchliffZustand): void {
    const gl = this.gl;
    if (gl.isContextLost() || !this.prog) return;
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.prog);
    gl.bindTexture(gl.TEXTURE_2D, this.tex ?? null);
    gl.uniform1i(this.u.lut!, 0);
    gl.uniform2f(this.u.R!, width, height);
    gl.uniform1f(this.u.phi!, z.phi);
    gl.uniform1f(this.u.portrait!, z.hochkant ? 1 : 0);
    gl.uniform1f(this.u.skala!, z.skala);
    gl.uniform1f(this.u.wellen!, z.wellen);
    gl.uniform1fv(this.u.edge!, z.kanten);
    gl.uniform1fv(this.u.gmax!, GMAX);
    gl.uniform1fv(this.u.hell!, z.hell);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  gibFrei(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
