# Deployment

Die Anwendung besteht nach dem Bauen aus statischen Dateien. Es gibt keinen Server-Code, keine Datenbank und keine
Zugangsdaten.

> **Vor dem Veröffentlichen:** Dieses Projekt ist bisher bewusst nirgends öffentlich. Wer es ins Netz stellt, sollte
> vorher eine Lizenz festlegen und, je nach Land, Impressum und Datenschutzhinweis ergänzen.

## Bauen

```bash
npm ci
npm run build     # prüft Inhalte und Typen, schreibt dist/ (rund 9 MB, davon etwa 0,35 MB für die Startseite)
```

## Ausliefern

Den Inhalt von `dist/` in ein beliebiges Verzeichnis eines Webservers legen. Alle Pfade sind relativ, die Adressen der
Ansichten stehen hinter einem `#`. Daraus folgt:

- Unterverzeichnisse funktionieren ohne Einstellung (`https://beispiel.de/museum/`).
- Umleitungsregeln für Unterseiten sind nicht nötig.
- Der Aufruf von `dist/index.html` direkt von der Festplatte geht **nicht**, weil Browser Module aus Dateien sperren.
  Dafür gibt es die Einzeldatei (unten).

### Beispiel nginx

```nginx
server {
  listen 443 ssl;
  server_name beispiel.de;
  root /var/www/stein-silizium;

  gzip on;
  gzip_types text/css application/javascript application/json image/svg+xml;

  # Dateinamen in assets/ enthalten eine Prüfsumme und ändern sich mit dem Inhalt
  location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
  }
  location / {
    add_header Cache-Control "no-cache";
    add_header Content-Security-Policy "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-ancestors 'self'" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer" always;
  }
}
```

`'unsafe-inline'` bei den Stilen ist nötig, weil die Anwendung Zeitfarben als Stilattribute setzt. Weitere Quellen
braucht sie nicht: Schriften, Karten und Bilder liegen alle in `assets/`.

### Andere Anbieter

Jeder Dienst für statische Seiten reicht aus. Einzustellen sind nur der Baubefehl `npm run build`, das Verzeichnis
`dist` und Node 22 oder neuer.

## Neue Fassung einspielen

1. `npm ci && npm run check && npm run build && npm run e2e`
2. Zuerst die neuen Dateien in `assets/` hochladen, danach `index.html`. Alte Dateien in `assets/` einige Tage liegen
   lassen: Wer die Seite noch offen hat, lädt daraus nach. Fehlt eine Datei trotzdem, bietet die Anwendung an, neu zu
   laden.

Fortschritt und Spielstände liegen im Browser der Besucher und überstehen den Wechsel. Ihr Format trägt eine
Versionsnummer (`src/core/feldbuch.ts`, `src/tal/speicher.ts`); wer es ändert, muss alte Stände weiter einlesen.

## Einzeldatei

```bash
npm run build:single   # dist-single/index.html, rund 9 MB
```

Die Datei enthält alles, auch Schriften und Bilder. Sie läuft per Doppelklick ohne Internet und eignet sich zum
Weitergeben, für Vorführgeräte und Archive. Im Netz ist `dist/` besser, weil dort nur geladen wird, was gebraucht wird.

## Datenschutz

Die Anwendung ruft nach dem Laden keine fremden Adressen auf, setzt keine Cookies und misst keine Besuche. Im lokalen
Speicher des Browsers stehen unter `stein-silizium:…` nur Feldbuch, Einstellungen und Täler. Verweise auf Quellen öffnen
sich erst auf Klick.

## Als Seite auf claude.ai

```bash
npm run build:claude   # seite/, 385 Dateien, rund 8 MB
```

`vite.claude.config.ts` baut dieselbe Anwendung mit wenigen, kurz benannten Dateien, denn jede wird beim Hochladen
einzeln angemeldet. Die Seite nutzt vier Dienste, die nach dem Hochladen freigeschaltet werden: `db` und `user` für den
Fortschritt im Konto, `downloads` für „Als Datei sichern“ und `ui`, damit keine zweite Leiste über der Anwendung liegt.

Eingebettete Seiten verlieren ihren lokalen Speicher leicht. Deshalb gleicht `src/core/abgleich.ts` Feldbuch und Täler
mit dem Konto ab, jede Person sieht nur ihre eigenen. Überall sonst gibt es `window.claude` nicht, dann ruht dieser
Teil, und die Anwendung spricht mit keinem fremden Server.
