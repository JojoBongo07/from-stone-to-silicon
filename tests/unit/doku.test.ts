import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Die Zahlen in README und Doku stammen aus den Inhalten und sollen mit ihnen Schritt halten */
const lies = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const json = <T>(p: string) => JSON.parse(lies(`src/generated/de/${p}.json`)) as T;

describe('Zahlen in der Dokumentation', () => {
  const { tech, kanten } = json<{ tech: unknown[]; kanten: unknown[] }>('core');
  const readme = lies('README.md');

  it('nennt Einträge, Verbindungen, Stationen und Quellen, wie sie sind', () => {
    expect(readme).toContain(`${tech.length} Technologien und ${kanten.length} begründete Verbindungen`);
    expect(readme).toContain(`${json<unknown[]>('punkte').length} Stationen auf`);
    expect(readme).toContain(`${json<unknown[]>('quellen').length} Quellen, jede`);
    expect(lies('docs/ARCHITEKTUR.md')).toContain(`${tech.length} Modelle`);
    expect(lies('docs/EINSCHRAENKUNGEN.md')).toContain(`${tech.length} Einträge`);
  });

  it('verweist nur auf Dateien, die es gibt', () => {
    for (const [, ziel] of readme.matchAll(/(?:\]\(|src=")(docs\/[^)#"]+)/g))
      expect(lies(ziel!), ziel).not.toBe('');
  });
});
