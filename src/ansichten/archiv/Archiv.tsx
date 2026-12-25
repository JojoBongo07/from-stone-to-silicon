import { useRoute } from '../../core/router.ts';
import { Artikel } from './Artikel.tsx';
import { Bestand } from './Bestand.tsx';

export default function Archiv() {
  const { id } = useRoute();
  return id ? <Artikel key={id} id={id} /> : <Bestand />;
}
