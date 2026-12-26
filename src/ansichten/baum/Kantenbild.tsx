import { tech } from '../../content/data.ts';
import type { LinkType } from '../../content/vocab.ts';
import { cx, zeitStil } from '../../ui/index.tsx';
import s from './baum.module.css';

/** Kleine Linie in der Art der Kante, wie im Baum gezeichnet; `farbe` ist der Eintrag, von dem sie kommt, `voll` füllt die Breite */
export function Kantenbild({ typ, farbe, voll }: { typ: LinkType; farbe?: string; voll?: boolean }) {
  const e = farbe ? tech(farbe)?.epoche : undefined;
  return (
    <svg
      className={cx(s.kantenbild, 'zeit')}
      style={e && zeitStil(e)}
      viewBox="0 0 36 10"
      width={voll ? '100%' : 36}
      height={10}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {typ === 'parallel' ? (
        <path d="M0 3h36M0 7h36" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
      ) : (
        <path
          d="M0 5h36"
          vectorEffect="non-scaling-stroke"
          strokeWidth={typ === 'technisch' ? 3 : typ === 'plausibel' ? 2.4 : 1.4}
          strokeDasharray={typ === 'plausibel' ? '0.1 5' : undefined}
          strokeLinecap={typ === 'plausibel' ? 'round' : 'butt'}
        />
      )}
    </svg>
  );
}
