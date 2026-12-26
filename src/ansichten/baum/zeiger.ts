import { useEffect, useRef } from 'react';
import type { Edge } from '../../content/types.ts';
import type { Baumbild } from './zeichnung.ts';

/** Ziehen, Zoomen und Antippen auf der Leinwand */
export function useZeiger(
  ref: { current: HTMLCanvasElement | null },
  bild: { current: Baumbild | null },
  ziel: { knoten: (id: string) => void; kante: (e: Edge) => void; leer: () => void },
): void {
  const z = useRef(ziel);
  z.current = ziel;
  useEffect(() => {
    const c = ref.current!;
    const finger = new Map<number, [number, number]>();
    let weg = 0,
      vx = 0,
      vy = 0,
      zuletzt = 0,
      raf = 0;
    const ort = (e: PointerEvent | WheelEvent): [number, number] => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const runter = (e: PointerEvent): void => {
      if (e.pointerType === 'mouse' && e.button > 1) return;
      cancelAnimationFrame(raf);
      c.setPointerCapture(e.pointerId);
      if (!finger.size) weg = 0;
      finger.set(e.pointerId, ort(e));
      vx = vy = 0;
      zuletzt = e.timeStamp;
    };
    const zieh = (e: PointerEvent): void => {
      const b = bild.current;
      if (!b) return;
      const p = ort(e);
      const alt = finger.get(e.pointerId);
      if (!alt) {
        if (e.pointerType !== 'mouse') return;
        const k = b.knotenBei(...p);
        const q = k ? null : b.sicht.k > 0.13 ? b.kanteBei(...p) : null;
        b.schwebe(k, q);
        c.style.cursor = k || q ? 'pointer' : 'grab';
        return;
      }
      const dx = p[0] - alt[0],
        dy = p[1] - alt[1];
      weg += Math.hypot(dx, dy);
      if (finger.size === 2) {
        const [o] = [...finger].filter(([i]) => i !== e.pointerId).map(([, q]) => q);
        const d0 = Math.hypot(alt[0] - o![0], alt[1] - o![1]),
          d1 = Math.hypot(p[0] - o![0], p[1] - o![1]);
        const mx = (p[0] + o![0]) / 2,
          my = (p[1] + o![1]) / 2;
        finger.set(e.pointerId, p);
        if (d0 > 8) b.zoome(d1 / d0, mx, my);
        b.setzeSicht({ ...b.sicht, x: b.sicht.x - dx / 2 / b.sicht.k, y: b.sicht.y - dy / 2 / b.sicht.k });
        return;
      }
      finger.set(e.pointerId, p);
      if (weg < 5) return;
      c.style.cursor = 'grabbing';
      const dt = Math.max(1, e.timeStamp - zuletzt);
      zuletzt = e.timeStamp;
      vx = vx * 0.6 + (dx / dt) * 0.4;
      vy = vy * 0.6 + (dy / dt) * 0.4;
      b.setzeSicht({ ...b.sicht, x: b.sicht.x - dx / b.sicht.k, y: b.sicht.y - dy / b.sicht.k });
    };
    const hoch = (e: PointerEvent): void => {
      const b = bild.current;
      const da = finger.delete(e.pointerId);
      if (!b || !da || finger.size) return;
      c.style.cursor = '';
      if (e.type === 'pointercancel') return;
      if (weg < 6) {
        const p = ort(e);
        const k = b.knotenBei(...p);
        if (k) return z.current.knoten(k);
        const q = b.kanteBei(...p);
        return q ? z.current.kante(q) : z.current.leer();
      }
      // Ausrollen
      if (e.timeStamp - zuletzt < 60 && Math.hypot(vx, vy) > 0.15) {
        let t0 = performance.now();
        const roll = (t: number): void => {
          const dt = Math.min(40, t - t0);
          t0 = t;
          vx *= Math.exp(-dt / 220);
          vy *= Math.exp(-dt / 220);
          b.setzeSicht({
            ...b.sicht,
            x: b.sicht.x - (vx * dt) / b.sicht.k,
            y: b.sicht.y - (vy * dt) / b.sicht.k,
          });
          if (Math.hypot(vx, vy) > 0.02) raf = requestAnimationFrame(roll);
        };
        raf = requestAnimationFrame(roll);
      }
    };
    const rad = (e: WheelEvent): void => {
      const b = bild.current;
      if (!b) return;
      e.preventDefault();
      cancelAnimationFrame(raf);
      const stufig = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 60);
      if (e.ctrlKey || stufig) {
        const d = e.deltaMode ? e.deltaY * 30 : e.deltaY;
        b.zoome(Math.exp(-d * (e.ctrlKey && !stufig ? 0.012 : 0.0017)), ...ort(e));
      } else
        b.setzeSicht({
          ...b.sicht,
          x: b.sicht.x + e.deltaX / b.sicht.k,
          y: b.sicht.y + e.deltaY / b.sicht.k,
        });
    };
    const doppelt = (e: MouseEvent): void => bild.current?.zoome(1.8, ...ort(e as unknown as WheelEvent));
    const raus = (): void => void bild.current?.schwebe(null, null);
    c.addEventListener('pointerdown', runter);
    c.addEventListener('pointermove', zieh);
    c.addEventListener('pointerup', hoch);
    c.addEventListener('pointercancel', hoch);
    c.addEventListener('pointerleave', raus);
    c.addEventListener('wheel', rad, { passive: false });
    c.addEventListener('dblclick', doppelt);
    return () => {
      cancelAnimationFrame(raf);
      c.removeEventListener('pointerdown', runter);
      c.removeEventListener('pointermove', zieh);
      c.removeEventListener('pointerup', hoch);
      c.removeEventListener('pointercancel', hoch);
      c.removeEventListener('pointerleave', raus);
      c.removeEventListener('wheel', rad);
      c.removeEventListener('dblclick', doppelt);
    };
  }, [ref, bild]);
}
