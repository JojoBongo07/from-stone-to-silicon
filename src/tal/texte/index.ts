import { mehrsprachig } from '../../i18n/index.ts';
import { HINWEIS_TEXT, UI } from './bedienung.de.ts';
import { EREIGNIS_TEXT } from './ereignisse.de.ts';
import {
  chronikSatz,
  folgen,
  fuellung,
  generationen,
  koennenText,
  mangelText,
  menschen,
  und,
} from './saetze.de.ts';
import {
  ARBEIT_TEXT,
  BAU_TEXT,
  GRUPPEN,
  MARKE_TEXT,
  NACHBAR_TEXT,
  ORT_TEXT,
  STOFF_TEXT,
  VERMAECHTNIS_TEXT,
  WELT_TEXT,
} from './tal.de.ts';

/** Alle Texte des Spiels. Eine weitere Sprache braucht dieselben Dateien mit anderer Endung. */
export const talTexte = mehrsprachig({
  de: {
    ui: UI,
    hinweis: HINWEIS_TEXT,
    ereignis: EREIGNIS_TEXT,
    arbeit: ARBEIT_TEXT,
    gruppen: GRUPPEN,
    bau: BAU_TEXT,
    marke: MARKE_TEXT,
    nachbar: NACHBAR_TEXT,
    ort: ORT_TEXT,
    stoff: STOFF_TEXT,
    vermaechtnis: VERMAECHTNIS_TEXT,
    welt: WELT_TEXT,
    koennen: koennenText,
    mangel: mangelText,
    satz: chronikSatz,
    folgen,
    fuellung,
    generationen,
    menschen,
    und,
  },
});
