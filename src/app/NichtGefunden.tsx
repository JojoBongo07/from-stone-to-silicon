import { useT } from '../i18n/index.ts';
import { KnopfVerweis, Schild } from '../ui/index.tsx';
import s from './app.module.css';

export function NichtGefunden({ text }: { text?: string }) {
  const t = useT();
  return (
    <div className={s.fehler}>
      <Schild className={s.fehlerSchild}>
        <h1>{t.titel.unbekannt}</h1>
        <p className="lese">{text ?? t.fehler.unbekanntText}</p>
        <div className={s.reihe}>
          <KnopfVerweis art="haupt" href="#/">
            {t.fehler.start}
          </KnopfVerweis>
          <KnopfVerweis href="#/archiv">{t.nav.archiv}</KnopfVerweis>
        </div>
      </Schild>
    </div>
  );
}
