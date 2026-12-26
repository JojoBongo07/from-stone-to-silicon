import { useFeldbuch } from '../core/feldbuch.ts';
import { useT } from '../i18n/index.ts';
import { Dialog, Schalter, Segmente } from '../ui/index.tsx';
import s from './app.module.css';

export function EinstellungenDialog({ offen, onZu }: { offen: boolean; onZu: () => void }) {
  const t = useT().einstellungen;
  return (
    <Dialog offen={offen} onZu={onZu} titel={t.titel}>
      <Einstellungen />
    </Dialog>
  );
}

export function Einstellungen() {
  const t = useT().einstellungen;
  const e = useFeldbuch((z) => z.einstellungen);
  const stelle = useFeldbuch((z) => z.stelle);
  return (
    <div className={s.einstellungen}>
      <div>
        <h3>{t.schrift}</h3>
        <Segmente
          label={t.schrift}
          wert={e.schrift}
          onWahl={(schrift) => stelle({ schrift })}
          optionen={(['klein', 'normal', 'gross', 'sehrgross'] as const).map((w) => ({
            wert: w,
            name: t.schriften[w],
          }))}
        />
      </div>
      <div>
        <h3>{t.qualitaet}</h3>
        <Segmente
          label={t.qualitaet}
          wert={e.qualitaet}
          onWahl={(qualitaet) => stelle({ qualitaet })}
          optionen={(['auto', 'hoch', 'mittel', 'niedrig'] as const).map((w) => ({
            wert: w,
            name: t.qualitaeten[w],
          }))}
        />
        <p>{t.qualitaetText}</p>
      </div>
      <div>
        <Schalter
          an={e.bewegung === 'reduziert'}
          onWechsel={(v) => stelle({ bewegung: v ? 'reduziert' : 'system' })}
        >
          {t.bewegung}
        </Schalter>
        <p>{t.bewegungText}</p>
      </div>
      <div>
        <Schalter an={e.ton} onWechsel={(ton) => stelle({ ton })}>
          {t.ton}
        </Schalter>
        <p>{t.tonText}</p>
      </div>
    </div>
  );
}
