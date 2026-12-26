import { aufClaude, dienst } from './konto.ts';

interface Dateidienst {
  save(d: { filename: string; data: string }): Promise<unknown>;
}

/** Text als Datei anbieten. Falsch, wenn die Person ablehnt oder die umgebende Seite keine Dateien erlaubt */
export async function speichereDatei(
  name: string,
  inhalt: string,
  typ = 'application/json',
): Promise<boolean> {
  if (aufClaude()) {
    const d = await dienst<Dateidienst>('downloads');
    return d
      ? d.save({ filename: name, data: inhalt }).then(
          () => true,
          () => false,
        )
      : false;
  }
  const u = URL.createObjectURL(new Blob([inhalt], { type: typ })),
    l = document.createElement('a');
  l.href = u;
  l.download = name;
  l.click();
  // Safari bricht den Vorgang ab, wenn die Adresse sofort verschwindet
  setTimeout(() => URL.revokeObjectURL(u), 10_000);
  return true;
}
