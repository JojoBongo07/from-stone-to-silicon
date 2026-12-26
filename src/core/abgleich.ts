import { holeTal, pruefe, sichere, taeler, vergiss } from '../tal/speicher.ts';
import { auszug, pruefeFeldbuch, useFeldbuch, vereine } from './feldbuch.ts';
import { dienst, useKonto } from './konto.ts';
import { beiAenderung, lesen, roh, schreiben } from './persist.ts';

/**
 * Gleicht Feldbuch und Täler mit dem Konto auf claude.ai ab. Eingebettete Seiten verlieren ihren lokalen Speicher
 * leicht, auf dem iPhone oft schon beim Schließen. Der lokale Speicher bleibt die Arbeitskopie, das Spiel wartet nie
 * auf das Netz.
 *
 * `stand` merkt sich je Eintrag, was zuletzt in beiden gleich war. So ist zu erkennen, wer etwas geändert hat: nur
 * das Konto (dann gilt es), nur dieses Gerät (dann wird gesendet) oder beide. Dann werden Feldbücher vereint, und bei
 * einem Tal gilt der jüngere Stand.
 */
export interface Beleg {
  id: string;
  data(): Record<string, unknown> | undefined;
}
export interface Ablage {
  doc(id: string): { set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> };
  onSnapshot(
    da: (s: { docs: Beleg[]; metadata: { fromCache: boolean } }) => void,
    fehler: (e: unknown) => void,
  ): () => void;
}
const FELDBUCH = 'feldbuch',
  STAND = 'konto',
  istTal = (k: string): boolean => k.startsWith('tal:');

/** Kurzer Fingerabdruck (cyrb53), damit nicht jeder Spielstand doppelt im Speicher liegt */
export function abdruck(s: string): string {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const hier = (k: string): string | undefined =>
  k === FELDBUCH ? JSON.stringify(auszug(useFeldbuch.getState())) : roh(k);
const lies = (text: unknown): unknown => {
  try {
    return typeof text === 'string' ? JSON.parse(text) : undefined;
  } catch {
    return undefined;
  }
};

/** Beginnt den Abgleich mit einer Ablage; liefert die Funktion, die ihn beendet */
export function gleicheAb(ablage: Ablage, ich: string, pause = 1000): () => void {
  const stand: Record<string, string> = { ...lesen<Record<string, string>>(STAND) },
    offen = new Set<string>();
  let still = false,
    laeuft = false,
    geantwortet = false,
    imKonto = new Set<string>(),
    uhr: ReturnType<typeof setTimeout> | undefined;
  const leise = (f: () => void): void => {
    still = true;
    try {
      f();
    } finally {
      still = false;
    }
  };
  const gleich = (k: string): void => {
    const h = hier(k);
    if (h === undefined) delete stand[k];
    else stand[k] = abdruck(h);
  };
  const merke = (): void => leise(() => schreiben(STAND, stand));

  async function sende(): Promise<void> {
    clearTimeout(uhr);
    if (laeuft || !geantwortet) return;
    laeuft = true;
    let warte = pause;
    for (const k of [...offen]) {
      offen.delete(k);
      const text = hier(k);
      try {
        if (text === undefined) {
          await ablage.doc(k).delete();
          delete stand[k];
        } else if (abdruck(text) !== stand[k]) {
          await ablage.doc(k).set({ text, von: ich });
          stand[k] = abdruck(text);
        }
      } catch (e) {
        // Zu groß oder kein Platz mehr: Ein neuer Versuch hilft nicht, der Stand bleibt auf diesem Gerät
        const code = (e as { code?: string } | null)?.code;
        if (code !== 'invalid_argument' && code !== 'quota_exceeded') {
          offen.add(k);
          warte = pause * 8;
        }
      }
    }
    laeuft = false;
    merke();
    if (offen.size) uhr = setTimeout(() => void sende(), warte);
  }
  const vormerken = (k: string): void => {
    offen.add(k);
    clearTimeout(uhr);
    uhr = setTimeout(() => void sende(), pause);
  };

  function nimmFeldbuch(text: string): void {
    const fern = pruefeFeldbuch(lies(text));
    if (!fern) return;
    const unberuehrt = abdruck(hier(FELDBUCH)!) === stand[FELDBUCH],
      f = useFeldbuch.getState();
    f.ersetze(unberuehrt ? fern : vereine(fern, auszug(f)));
    if (unberuehrt) return gleich(FELDBUCH);
    stand[FELDBUCH] = abdruck(JSON.stringify(fern));
    vormerken(FELDBUCH);
  }
  function nimmTal(k: string, text: string): void {
    const fern = pruefe(lies(text));
    if (!fern || `tal:${fern.id}` !== k) return;
    const da = holeTal(fern.id);
    if (da && da.zeit > fern.zeit) {
      stand[k] = abdruck(text);
      return vormerken(k);
    }
    if (da?.zeit === fern.zeit) return gleich(k);
    leise(() => sichere(fern));
    gleich(k);
    useKonto.setState((z) => ({
      nr: z.nr + 1,
      fern: { ...z.fern, [fern.id]: (z.fern[fern.id] ?? 0) + 1 },
    }));
  }

  const ende = ablage.onSnapshot(
    ({ docs, metadata }) => {
      for (const d of docs) {
        const { text, von } = d.data() ?? {};
        if (von === ich || typeof text !== 'string' || abdruck(text) === stand[d.id]) continue;
        if (d.id === FELDBUCH) nimmFeldbuch(text);
        else if (istTal(d.id)) nimmTal(d.id, text);
      }
      if (!metadata.fromCache) {
        const vorher = imKonto;
        imKonto = new Set(docs.map((d) => d.id));
        for (const { id } of taeler()) {
          const k = `tal:${id}`;
          if (imKonto.has(k) || offen.has(k)) continue;
          // Es lag schon im Konto und ist hier seither unverändert: Ein anderes Gerät hat das Tal gelöscht
          if ((vorher.has(k) || !geantwortet) && stand[k] && stand[k] === abdruck(hier(k) ?? '')) {
            leise(() => vergiss(id));
            delete stand[k];
            useKonto.setState((z) => ({ nr: z.nr + 1 }));
          } else vormerken(k);
        }
        if (!imKonto.has(FELDBUCH) && lesen(FELDBUCH)) vormerken(FELDBUCH);
        geantwortet = true;
        useKonto.setState({ verbunden: true });
      }
      merke();
    },
    () => useKonto.setState({ verbunden: false }),
  );
  beiAenderung((k) => {
    if (!still && (k === FELDBUCH || istTal(k))) vormerken(k);
  });
  const weg = (): void => {
    if (document.visibilityState === 'hidden' && offen.size) void sende();
  };
  document.addEventListener('visibilitychange', weg);
  return () => {
    clearTimeout(uhr);
    ende();
    beiAenderung(null);
    document.removeEventListener('visibilitychange', weg);
  };
}

/** Verbindet mit dem Konto, sofern die Seite auf claude.ai läuft und jemand angemeldet ist */
export async function verbinde(): Promise<void> {
  void dienst('downloads');
  const [db, person] = await Promise.all([
    dienst<{ collection(pfad: string): Ablage }>('db'),
    dienst<{ id(): Promise<string | null> }>('user'),
  ]);
  const id = await person?.id();
  if (db && id) gleicheAb(db.collection(`data/users/${id}`), Math.random().toString(36).slice(2));
}
