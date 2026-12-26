import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { bildVon } from '../bilder/index.ts';
import { ladeExponat, type Exponat } from '../exponate/index.ts';
import { useT } from '../i18n/index.ts';
import { Icon, SymbolKnopf, cx } from '../ui/index.tsx';
import { Buehne } from './buehne.ts';
import { vitrine, type VitrineGriff } from './vitrine.ts';
import s from './vitrine.module.css';

interface Props {
  id: string;
  name: string;
  className?: string;
  children?: ReactNode;
}

/** Drehbares Exponat auf Feuersteingrund. Bis das Modell steht, zeigt sie das Vorschaubild. */
export function Vitrine({ id, name, className, children }: Props) {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const griff = useRef<VitrineGriff | null>(null);
  const [lage, setLage] = useState<'laedt' | 'da' | 'fehlt' | 'ohne'>('laedt');
  const [ex, setEx] = useState<Pick<Exponat, 'regler' | 'takt' | 'laeuft' | 'hinweis'> | null>(null);
  const [regler, setRegler] = useState(0);
  const [laeuft, setLaeuft] = useState(false);
  /** Beschriftung, die sich mit dem Regler ändert */
  const [text, setText] = useState('');
  const [offen, setOffen] = useState(false);

  useEffect(() => {
    let lebt = true;
    let buehne: Buehne | null = null;
    setLage('laedt');
    setEx(null);
    setText('');
    setOffen(false);
    ladeExponat(id).then(
      (bau) => {
        if (!lebt || !canvas.current) return;
        if (!bau) return setLage('fehlt');
        buehne = Buehne.erstelle(canvas.current);
        if (!buehne) return setLage('ohne');
        const e = bau();
        e.gruppe.userData.melde = (neu: string) => lebt && setText(neu);
        setText(typeof e.gruppe.userData.bildtext === 'string' ? e.gruppe.userData.bildtext : '');
        const v = vitrine(buehne.umfeld, e, { auftritt: true });
        griff.current = v;
        buehne.setze(v, () => lebt && setLage('da'));
        setEx(e);
        setRegler(e.regler?.wert ?? 0);
        setLaeuft(!!e.laeuft && !buehne.umfeld.ruhig);
      },
      (e: unknown) => {
        console.error(e);
        if (lebt) setLage('fehlt');
      },
    );
    return () => {
      lebt = false;
      griff.current = null;
      buehne?.entsorge();
    };
  }, [id]);

  const taste = (e: KeyboardEvent): void => {
    const g = griff.current;
    if (!g || e.target !== e.currentTarget) return;
    const w = 0.18;
    const wege: Record<string, () => void> = {
      ArrowLeft: () => g.drehe(-w, 0),
      ArrowRight: () => g.drehe(w, 0),
      ArrowUp: () => g.drehe(0, -w * 0.7),
      ArrowDown: () => g.drehe(0, w * 0.7),
      '+': () => g.naeher(0.82),
      '-': () => g.naeher(1.22),
      '0': () => g.zurueck(),
    };
    const f = wege[e.key];
    if (f) {
      e.preventDefault();
      f();
    }
  };

  const bild = bildVon(id);
  return (
    <figure className={cx('flint bildgrund', s.vitrine, className)}>
      <div
        className={s.flaeche}
        role="img"
        aria-label={t.drei.ansicht(name)}
        tabIndex={lage === 'da' ? 0 : -1}
        onKeyDown={taste}
      >
        {bild && lage !== 'da' && <img src={bild} alt="" className={s.bild} />}
        {!bild && (lage === 'fehlt' || lage === 'ohne') && <p className={s.fehlt}>{t.drei.fehlt}</p>}
        {/* Neues Canvas je Exponat: Ein freigegebener WebGL-Kontext lässt sich nicht wiederverwenden */}
        <canvas key={id} ref={canvas} className={s.canvas} data-lage={lage} />
      </div>
      {lage === 'da' && (
        <div className={s.leiste}>
          {text && <p className={s.bildtext}>{text}</p>}
          {ex?.regler && (
            <label className={s.regler}>
              <span>{ex.regler.name}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={regler}
                aria-valuetext={text || undefined}
                style={{ ['--fuellung' as string]: `${regler * 100}%` }}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setRegler(v);
                  griff.current?.regler(v);
                }}
              />
            </label>
          )}
          {ex?.hinweis && (
            <p className={s.modell} data-offen={offen || undefined}>
              {ex.hinweis}
            </p>
          )}
          <span className={s.hinweis}>
            <Icon name="drehen" size={18} />
            <span>{t.drei.drehen}</span>
          </span>
          <div className={s.knoepfe}>
            {ex?.hinweis && (
              <SymbolKnopf
                name="info"
                label={t.drei.modell}
                className={s.info}
                aria-expanded={offen}
                onClick={() => setOffen(!offen)}
              />
            )}
            {ex?.takt && (
              <SymbolKnopf
                name={laeuft ? 'pause' : 'abspielen'}
                label={laeuft ? t.drei.anhalten : t.drei.bewegen}
                onClick={() => {
                  griff.current?.spiele(!laeuft);
                  setLaeuft(!laeuft);
                }}
              />
            )}
            <SymbolKnopf name="minus" label={t.drei.weiter} onClick={() => griff.current?.naeher(1.22)} />
            <SymbolKnopf name="plus" label={t.drei.naeher} onClick={() => griff.current?.naeher(0.82)} />
            <SymbolKnopf name="einpassen" label={t.drei.zurueck} onClick={() => griff.current?.zurueck()} />
          </div>
        </div>
      )}
      {lage === 'ohne' && <p className={s.meldung}>{t.fehler.keinWebgl}</p>}
      {children}
    </figure>
  );
}
