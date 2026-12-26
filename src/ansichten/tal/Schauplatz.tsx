import { useEffect, useRef, useState } from 'react';
import { KNAPP, useMedien } from '../../app/umwelt.ts';
import { zahl } from '../../core/time.ts';
import { talTexte } from '../../tal/texte/index.ts';
import type { Zustand } from '../../tal/typen.ts';
import { Buehne } from '../../three/buehne.ts';
import type { Tal } from '../../tal/land/tal.ts';
import { Aufbau } from '../../ui/index.tsx';
import s from './tal.module.css';

/**
 * Das Tal in 3D. Der Zustand kommt von außen; das Programm gleicht nur ab, was sich geändert hat.
 * `probe`: Vorschau in der Auswahl, zeigt alle Fundorte.
 */
export function Schauplatz({ z, probe }: { z: Zustand; probe?: boolean }) {
  const t = talTexte.use(),
    { ui } = t;
  const canvas = useRef<HTMLCanvasElement>(null),
    halter = useRef<HTMLDivElement>(null);
  const programm = useRef<Tal | null>(null);
  const [ohne, setOhne] = useState(false);
  const [da, setDa] = useState(false);
  const [steht, setSteht] = useState(false);
  const schmal = useMedien(KNAPP);

  useEffect(() => {
    let weg = (): void => undefined,
      tot = false;
    import('../../tal/land/tal.ts').then(
      ({ Tal }) => {
        if (tot || !canvas.current) return;
        weg = Buehne.bald(canvas.current, (b) => {
          if (!b) return setOhne(true);
          programm.current = new Tal(b.umfeld, halter.current!);
          b.setze(programm.current, () => setSteht(true));
          // Schon jetzt melden: Die Tafel braucht den Zustand, bevor das erste Bild fertig ist
          setDa(true);
        });
      },
      () => setOhne(true),
    );
    return () => {
      tot = true;
      programm.current = null;
      weg();
    };
  }, []);
  useEffect(() => {
    programm.current?.zeige(z, {
      probe: !!probe,
      namen: (o) => t.ort[o]!.n,
      bau: (b) => t.bau[b].n,
      nachbar: (n) => t.nachbar[n]!.n,
    });
  }, [z, probe, t, da]);
  useEffect(() => programm.current?.neuVermessen(), [schmal, da]);

  // Ziehen dreht, Mausrad und zwei Finger holen heran
  useEffect(() => {
    const h = halter.current!,
      finger = new Map<number, { x: number; y: number }>();
    let weite = 0,
      strecke = 0;
    const runter = (e: PointerEvent): void => {
      if ((e.target as HTMLElement).closest('button,a,[data-fest]')) return;
      finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (finger.size === 1 && e.pointerType === 'mouse') h.setPointerCapture(e.pointerId);
      const [a, b] = [...finger.values()];
      weite = a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
      strecke = 0;
    };
    const zieh = (e: PointerEvent): void => {
      const f = finger.get(e.pointerId);
      if (!f) return programm.current?.zeiger(e.clientX, e.clientY);
      strecke += Math.hypot(e.clientX - f.x, e.clientY - f.y);
      if (finger.size === 1) programm.current?.drehe(e.clientX - f.x, e.clientY - f.y);
      finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...finger.values()];
      if (a && b) {
        const w = Math.hypot(a.x - b.x, a.y - b.y);
        if (weite > 0) programm.current?.naeher(weite / w);
        weite = w;
      }
    };
    const hoch = (e: PointerEvent): void => {
      // Tippen fragt nach, was dort steht
      if (finger.delete(e.pointerId) && strecke < 8) programm.current?.zeiger(e.clientX, e.clientY);
    };
    const rad = (e: WheelEvent): void => {
      if ((e.target as HTMLElement).closest('[data-fest]')) return;
      e.preventDefault();
      programm.current?.naeher(Math.exp(e.deltaY * (e.deltaMode ? 0.04 : 0.0012)));
    };
    const fort = (): void => programm.current?.zeiger(-1, -1);
    const l: [string, (e: never) => void][] = [
      ['pointerdown', runter],
      ['pointermove', zieh],
      ['pointerup', hoch],
      ['pointercancel', hoch],
      ['pointerleave', fort],
    ];
    for (const [n, f] of l) h.addEventListener(n, f as EventListener);
    h.addEventListener('wheel', rad, { passive: false });
    return () => {
      for (const [n, f] of l) h.removeEventListener(n, f as EventListener);
      h.removeEventListener('wheel', rad);
    };
  }, []);

  const bauten = z.bauten.length ? `${t.und(z.bauten.map((b) => t.bau[b].n))}.` : '';
  return (
    <div
      ref={halter}
      className={s.szene}
      role="img"
      aria-label={`${ui.szene(t.welt[z.welt].n, z.menschen, Number(zahl(Math.round(z.wald * 100))), bauten)} ${ui.ziehen}`}
    >
      {!ohne && <canvas ref={canvas} />}
      {!steht && !ohne && <Aufbau text={ui.aufbau} />}
      {ohne && <p className={s.ohne}>{ui.ohne3d}</p>}
    </div>
  );
}
