import { Component, type ErrorInfo, type ReactNode } from 'react';
import { T } from '../i18n/index.ts';
import { Knopf, KnopfVerweis, Schild } from '../ui/index.tsx';
import s from './app.module.css';

interface Props {
  children: ReactNode;
  /** Ändert sich der Schlüssel (z. B. die Adresse), wird der Fehler verworfen. */
  schluessel: string;
}

export class Fehlergrenze extends Component<Props, { fehler: Error | null; schluessel: string }> {
  override state = { fehler: null as Error | null, schluessel: this.props.schluessel };

  static getDerivedStateFromError(fehler: Error): { fehler: Error } {
    return { fehler };
  }
  static getDerivedStateFromProps(
    p: Props,
    z: { schluessel: string },
  ): { fehler: null; schluessel: string } | null {
    return p.schluessel !== z.schluessel ? { fehler: null, schluessel: p.schluessel } : null;
  }
  override componentDidCatch(fehler: Error, info: ErrorInfo): void {
    console.error(fehler, info.componentStack);
  }
  override render(): ReactNode {
    const { fehler } = this.state;
    if (!fehler) return this.props.children;
    const t = T().fehler,
      ladefehler = /import|fetch|laden|load/i.test(fehler.message);
    // Ein Programmstück, das einmal fehlte, gibt React nicht mehr her. Neu laden holt auch die neuen Dateinamen,
    // falls inzwischen eine neue Fassung ausgeliefert wurde.
    const nochmal = (): void => (ladefehler ? window.location.reload() : this.setState({ fehler: null }));
    return (
      <div className={s.fehler}>
        <Schild className={s.fehlerSchild}>
          <h1>{t.titel}</h1>
          <p className="lese">{ladefehler ? t.laden : t.text}</p>
          <div className={s.reihe}>
            <Knopf art="haupt" onClick={nochmal}>
              {t.nochmal}
            </Knopf>
            <KnopfVerweis href="#/">{t.start}</KnopfVerweis>
          </div>
          <details>
            <summary>{t.details}</summary>
            <pre>{fehler.message}</pre>
          </details>
        </Schild>
      </div>
    );
  }
}

/** Fällt der Inhaltskern aus, gibt es noch keine Epochen und keine Navigation. */
export function Startfehler({ fehler }: { fehler: unknown }) {
  const t = T().fehler;
  return (
    <div className={s.fehler}>
      <Schild className={s.fehlerSchild}>
        <h1>{t.titel}</h1>
        <p className="lese">{t.laden}</p>
        <Knopf art="haupt" onClick={() => window.location.reload()}>
          {t.nochmal}
        </Knopf>
        <details>
          <summary>{t.details}</summary>
          <pre>{fehler instanceof Error ? fehler.message : String(fehler)}</pre>
        </details>
      </Schild>
    </div>
  );
}
