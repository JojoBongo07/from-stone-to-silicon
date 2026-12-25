import { useRoute } from '../../core/router.ts';
import { Auswahl } from './Auswahl.tsx';
import { Spiel } from './Spiel.tsx';

export default function TalAnsicht() {
  const { id } = useRoute();
  return id ? <Spiel key={id} id={id} /> : <Auswahl />;
}
