import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { klang } from '../../core/klang.ts';
import { auskunft, type Auskunft } from '../../tal/auskunft.ts';
import { entscheide, freieHaende, runde, summe } from '../../tal/maschine.ts';
import { ratePlan } from '../../tal/rat.ts';
import { holeTal, sichere, type Spielstand } from '../../tal/speicher.ts';
import type { ArbeitId, BauId, Eintrag, Zustand } from '../../tal/typen.ts';

/** Entscheidung, die gerade nachklingt: Die Karte zeigt noch Folgen und Echo */
export interface Nachklang {
  id: string;
  ziel?: string;
  wahl: string;
  /** Stand vor der Entscheidung, aus dem die Folgen lesbar sind */
  vorher: Zustand;
}
export interface Spiel {
  stand: Spielstand;
  z: Zustand;
  a: Auskunft;
  /** Was in der zuletzt vergangenen Generation geschah */
  neues: Eintrag[];
  /** Stand eine Generation zuvor, für Zu- und Abnahme */
  davor: Zustand | null;
  nachklang: Nachklang | null;
  laeuft: boolean;
  hand: (a: ArbeitId, d: number) => void;
  leeren: () => void;
  rat: () => void;
  verfolge: (id: string) => void;
  baue: (id: BauId | null) => void;
  weiter: () => void;
  viele: () => void;
  halt: () => void;
  waehle: (wahl: string) => void;
  verklungen: () => void;
  hinweisWeg: (id: string) => void;
}

export function useSpiel(id: string): Spiel | null {
  const [stand, setStand] = useState(() => holeTal(id));
  const ref = useRef(stand);
  const offen = useRef(false);
  const [nachklang, setNachklang] = useState<Nachklang | null>(null);
  const [lauf, setLauf] = useState(0);
  const [davor, setDavor] = useState<Zustand | null>(null);

  const setze = useCallback((s: Spielstand) => {
    ref.current = s;
    offen.current = true;
    setStand(s);
  }, []);
  const aendere = useCallback(
    (f: (z: Zustand) => Zustand) =>
      ref.current && setze({ ...ref.current, z: f(ref.current.z), zeit: Date.now() }),
    [setze],
  );

  // Sichern: kurz nach jeder Änderung und spätestens beim Verlassen
  useEffect(() => {
    const sichern = (): void => {
      if (offen.current && ref.current) sichere(ref.current);
      offen.current = false;
    };
    const h = setTimeout(sichern, 250);
    window.addEventListener('pagehide', sichern);
    return () => {
      clearTimeout(h);
      window.removeEventListener('pagehide', sichern);
      sichern();
    };
  }, [stand]);

  const weiter = useCallback((): boolean => {
    const s = ref.current;
    if (!s || s.z.ereignis || s.z.zuEnde) return false;
    const z = runde(s.z),
      neu = z.chronik.slice(s.z.chronik.length);
    setDavor(s.z);
    setze({ ...s, z, zeit: Date.now() });
    klang(
      neu.some((e) => e.art === 'gelernt' || e.art === 'bau')
        ? 'gelungen'
        : neu.some((e) => e.art === 'hunger' || e.art === 'verloren')
          ? 'dumpf'
          : 'abschlag',
    );
    return neu.length === 0 && !z.ereignis && !z.zuEnde;
  }, [setze]);

  // Mehrere Generationen am Stück, bis etwas geschieht
  useEffect(() => {
    if (lauf <= 0) return;
    const h = setTimeout(() => setLauf(weiter() ? lauf - 1 : 0), 950);
    return () => clearTimeout(h);
  }, [lauf, weiter]);

  const a = useMemo(() => (stand ? auskunft(stand.z) : null), [stand]);
  const neues = useMemo(
    () => (stand ? stand.z.chronik.filter((e) => e.r === stand.z.runde - 1) : []),
    [stand],
  );
  return useMemo(() => {
    if (!stand || !a) return null;
    return {
      stand,
      z: stand.z,
      a,
      neues,
      davor,
      nachklang,
      laeuft: lauf > 0,
      hand: (w, d) =>
        aendere((z) => {
          const n = z.plan[w] + d;
          if (n < 0 || (d > 0 && summe(z.plan) >= freieHaende(z))) return z;
          klang('klick');
          return { ...z, plan: { ...z.plan, [w]: n } };
        }),
      leeren: () =>
        aendere((z) => ({
          ...z,
          plan: Object.fromEntries(Object.keys(z.plan).map((k) => [k, 0])) as Zustand['plan'],
        })),
      rat: () => aendere((z) => ({ ...z, plan: ratePlan(z) })),
      verfolge: (k) =>
        aendere((z) => ({
          ...z,
          fokus: z.fokus.includes(k)
            ? z.fokus.filter((x) => x !== k)
            : z.fokus.length < 3
              ? [...z.fokus, k]
              : z.fokus,
        })),
      baue: (b) =>
        aendere((z) => ({
          ...z,
          baustelle: b ? (z.baustelle?.id === b ? z.baustelle : { id: b, stand: 0 }) : null,
        })),
      weiter: () => {
        setNachklang(null);
        weiter();
      },
      viele: () => {
        setNachklang(null);
        setLauf(weiter() ? 9 : 0);
      },
      halt: () => setLauf(0),
      waehle: (wahl) => {
        const z = ref.current?.z;
        if (!z?.ereignis) return;
        setNachklang({ id: z.ereignis.id, ziel: z.ereignis.ziel, wahl, vorher: z });
        aendere((x) => entscheide(x, wahl));
      },
      verklungen: () => setNachklang(null),
      hinweisWeg: (h) =>
        ref.current && setze({ ...ref.current, hinweise: [...new Set([...ref.current.hinweise, h])] }),
    } satisfies Spiel;
  }, [stand, a, neues, davor, nachklang, lauf, aendere, weiter, setze]);
}
