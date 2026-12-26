/** Text als Datei zum Herunterladen anbieten */
export function speichereDatei(name: string, inhalt: string, typ = 'application/json'): void {
  const u = URL.createObjectURL(new Blob([inhalt], { type: typ })),
    l = document.createElement('a');
  l.href = u;
  l.download = name;
  l.click();
  // Safari bricht den Vorgang ab, wenn die Adresse sofort verschwindet
  setTimeout(() => URL.revokeObjectURL(u), 10_000);
}
