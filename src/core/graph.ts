import type { Edge, TechCore } from '../content/types.ts';
import type { LinkType } from '../content/vocab.ts';

/**
 * Der Technologiegraph. Gerichtete Kanten laufen von der Voraussetzung (a) zur Folge (b),
 * Kanten vom Typ „parallel“ sind ungerichtet und zählen nie zur Abstammung.
 */
export class TechGraph {
  readonly nodes: ReadonlyMap<string, TechCore>;
  readonly edges: readonly Edge[];
  private readonly inn = new Map<string, Edge[]>();
  private readonly out = new Map<string, Edge[]>();
  private readonly par = new Map<string, Edge[]>();

  constructor(tech: readonly TechCore[], edges: readonly Edge[]) {
    this.nodes = new Map(tech.map((t) => [t.id, t]));
    this.edges = edges.filter((e) => this.nodes.has(e.a) && this.nodes.has(e.b));
    const push = (m: Map<string, Edge[]>, k: string, e: Edge): void => {
      const l = m.get(k);
      if (l) l.push(e);
      else m.set(k, [e]);
    };
    for (const e of this.edges) {
      if (e.typ === 'parallel') {
        push(this.par, e.a, e);
        push(this.par, e.b, e);
      } else {
        push(this.inn, e.b, e);
        push(this.out, e.a, e);
      }
    }
  }

  get(id: string): TechCore | undefined {
    return this.nodes.get(id);
  }
  /** Voraussetzungen und Einflüsse */
  incoming(id: string): readonly Edge[] {
    return this.inn.get(id) ?? [];
  }
  /** Folgeentwicklungen */
  outgoing(id: string): readonly Edge[] {
    return this.out.get(id) ?? [];
  }
  parallels(id: string): readonly Edge[] {
    return this.par.get(id) ?? [];
  }
  degree(id: string): number {
    return this.incoming(id).length + this.outgoing(id).length + this.parallels(id).length;
  }

  /** Alle Vorfahren mit ihrer kleinsten Entfernung (Generationen) */
  ancestors(id: string, types?: ReadonlySet<LinkType>): Map<string, number> {
    return this.walk(id, (n) =>
      this.incoming(n)
        .filter((e) => !types || types.has(e.typ))
        .map((e) => e.a),
    );
  }
  /** Alle Nachfahren mit ihrer kleinsten Entfernung */
  descendants(id: string, types?: ReadonlySet<LinkType>): Map<string, number> {
    return this.walk(id, (n) =>
      this.outgoing(n)
        .filter((e) => !types || types.has(e.typ))
        .map((e) => e.b),
    );
  }

  private walk(id: string, next: (n: string) => string[]): Map<string, number> {
    const dist = new Map<string, number>();
    let frontier = [id];
    let d = 0;
    while (frontier.length) {
      d++;
      const nextFrontier: string[] = [];
      for (const n of frontier)
        for (const m of next(n))
          if (m !== id && !dist.has(m)) {
            dist.set(m, d);
            nextFrontier.push(m);
          }
      frontier = nextFrontier;
    }
    return dist;
  }

  /** Kanten innerhalb einer Knotenmenge (ohne Parallelen) */
  edgesWithin(ids: ReadonlySet<string>): Edge[] {
    return this.edges.filter((e) => e.typ !== 'parallel' && ids.has(e.a) && ids.has(e.b));
  }

  /**
   * Kürzeste Verbindung zwischen zwei Einträgen.
   * Zuerst wird ein rein gerichteter Weg gesucht (A führte zu B, oder umgekehrt). Gibt es keinen, folgt der
   * kürzeste Weg über gemeinsame Vorfahren oder Folgen; gesicherte Kanten werden bevorzugt.
   * Die Schritte beginnen immer bei `from`, auch wenn es rückwärts durch die Zeit geht.
   */
  connect(from: string, to: string): { gerichtet: boolean; schritte: PathStep[] } | null {
    if (!this.nodes.has(from) || !this.nodes.has(to) || from === to) return null;
    const older = this.nodes.get(from)!.jahr <= this.nodes.get(to)!.jahr;
    const [a, b] = older ? [from, to] : [to, from];
    const directed = this.dijkstra(a, b, false);
    if (directed)
      return {
        gerichtet: true,
        schritte: older
          ? directed
          : directed.reverse().map((x) => ({ von: x.nach, nach: x.von, kante: x.kante, vorwaerts: false })),
      };
    const mixed = this.dijkstra(from, to, true);
    return mixed ? { gerichtet: false, schritte: mixed } : null;
  }

  private dijkstra(from: string, to: string, undirected: boolean): PathStep[] | null {
    const weight: Record<LinkType, number> = { technisch: 1, historisch: 1, plausibel: 1.6, parallel: 1.8 };
    const dist = new Map<string, number>([[from, 0]]);
    const prev = new Map<string, PathStep>();
    const open = new Set([from]);
    while (open.size) {
      let u = '';
      let best = Infinity;
      for (const n of open) {
        const d = dist.get(n)!;
        if (d < best) {
          best = d;
          u = n;
        }
      }
      if (u === to) break;
      open.delete(u);
      const steps: PathStep[] = this.outgoing(u).map((e) => ({
        von: u,
        nach: e.b,
        kante: e,
        vorwaerts: true,
      }));
      if (undirected) {
        steps.push(...this.incoming(u).map((e) => ({ von: u, nach: e.a, kante: e, vorwaerts: false })));
        steps.push(
          ...this.parallels(u).map((e) => ({
            von: u,
            nach: e.a === u ? e.b : e.a,
            kante: e,
            vorwaerts: true,
          })),
        );
      }
      for (const s of steps) {
        const d = best + weight[s.kante.typ];
        if (d < (dist.get(s.nach) ?? Infinity)) {
          dist.set(s.nach, d);
          prev.set(s.nach, s);
          open.add(s.nach);
        }
      }
    }
    if (!prev.has(to)) return null;
    const path: PathStep[] = [];
    for (let n = to; n !== from;) {
      const s = prev.get(n)!;
      path.unshift(s);
      n = s.von;
    }
    return path;
  }
}

export interface PathStep {
  von: string;
  nach: string;
  kante: Edge;
  vorwaerts: boolean;
}
