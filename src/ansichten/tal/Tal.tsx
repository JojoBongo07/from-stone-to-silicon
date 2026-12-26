import { useKonto } from '../../core/konto.ts';
import { useRoute } from '../../core/router.ts';
import { Auswahl } from './Auswahl.tsx';
import { Spiel } from './Spiel.tsx';

export default function TalAnsicht() {
  const { id } = useRoute();
  // Liefert ein anderes Gerät einen neueren Stand, beginnt die Ansicht mit ihm neu
  const fern = useKonto((z) => (id && z.fern[id]) || 0),
    nr = useKonto((z) => z.nr);
  return id ? <Spiel key={`${id} ${fern}`} id={id} /> : <Auswahl key={nr} />;
}
