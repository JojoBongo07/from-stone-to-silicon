import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './design/base.css';
import { App } from './app/App.tsx';
import { Startfehler } from './app/Fehlergrenze.tsx';
import { ladeKern } from './content/data.ts';
import { aufClaude } from './core/konto.ts';
import { sprache } from './i18n/index.ts';

const root = createRoot(document.getElementById('root')!);

if (aufClaude()) void import('./core/abgleich.ts').then((m) => m.verbinde());

ladeKern(sprache()).then(
  () =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  (e: unknown) => {
    console.error(e);
    root.render(<Startfehler fehler={e} />);
  },
);
