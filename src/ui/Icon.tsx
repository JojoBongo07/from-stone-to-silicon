import type { CategoryId } from '../content/vocab.ts';

/**
 * Eigener Zeichensatz: 24er-Raster, eine Strichstärke, gekappte Enden und harte Ecken,
 * passend zu den scharfen Endungen der Geologica.
 */
const PFADE = {
  // Bereiche
  reise: 'M3 8.5h18v7H3zM7 8.5l-1.4 7M11 8.5l1 7M14.5 8.5v7M17 8.5v7M19 8.5v7',
  baum: 'M4 5h4v4H4zM4 15h4v4H4zM16 10h4v4h-4zM8 7h3l3 5h2M8 17h3l3-5',
  archiv: 'M4 4h16v5H4zM4 9.5h16v5H4zM4 15h16v5H4zM10 6.5h4M10 12h4M10 17.5h4',
  werkstatt: 'M5 20 13.5 11.500M11 6l7 7 2.500-2.500-3-3 .5-2.500-2.500-1.500-2 1z',
  tal: 'M2 7l5 7 4-4 3 3 4-6 4 5M2 19c5-3 8 0 12-2 3-1.500 5-1 8-.5',
  karte: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  feldbuch: 'M6 3h13v18H6zM6 3v18M9.500 3v18M12.500 8h4M12.500 12h4M4 7h3M4 12h3M4 17h3',
  // Bedienung
  suche: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.300 15.300 21 21',
  schliessen: 'M5 5l14 14M19 5 5 19',
  zurueck: 'M14.500 5 7.500 12l7 7',
  vor: 'M9.500 5l7 7-7 7',
  auf: 'M5 14.500l7-7 7 7',
  ab: 'M5 9.500l7 7 7-7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  einpassen: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  abspielen: 'M7 4.500l12 7.500-12 7.500z',
  pause: 'M8 5v14M16 5v14',
  schritt: 'M5 5l9 7-9 7zM18 5v14',
  neustart: 'M5 12a7 7 0 1 0 2.200-5.100M7.500 3v4.300h4.300',
  tonAn: 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15 9a4 4 0 0 1 0 6M17.500 6.500a8 8 0 0 1 0 11',
  tonAus: 'M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15.500 9.500l5 5M20.500 9.500l-5 5',
  einstellungen: 'M4 7h9M17 7h3M13 4.500h4v5h-4zM4 17h3M11 17h9M7 14.500h4v5H7z',
  merken: 'M6 3.500h12V21l-6-4.500L6 21z',
  notiz: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500',
  sichern: 'M12 3.500v11M7.500 10.500l4.500 4.500 4.500-4.500M4 16v4.500h16V16',
  laden: 'M12 15V4M7.500 8.500 12 4l4.500 4.500M4 16v4.500h16V16',
  verbindung: 'M3.500 15.500h5v5h-5zM15.500 3.500h5v5h-5zM8.500 18H14l-4-12h5.500',
  filter: 'M3.500 5h17L14 13v6.500L10 17v-4z',
  liste: 'M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11',
  raster: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  info: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 11v6M12 7v2',
  warnung: 'M12 4 21 20H3zM12 10v5M12 16.500v1.700',
  haken: 'M4.500 12.500 10 18 19.500 6.500',
  extern: 'M10 5H5v14h14v-5M13 4h7v7M20 4 10.500 13.500',
  tauschen: 'M8 20V5M4 9l4-4.500L12 9M16 4v15M12 15l4 4.500 4-4.500',
  drehen: 'M4 12c0-2.500 3.500-4.500 8-4.500s8 2 8 4.500-3.500 4.500-8 4.500M12 13.500 9 16.500l3 3',
  ahnen: 'M20 12h-6l-4-6H4M14 12l-4 6H4M14 12H4',
  nachfahren: 'M4 12h6l4-6h6M10 12l4 6h6M10 12h10',
  menue: 'M4 7h16M4 12h16M4 17h16',
  zeit: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 7v5.500l3.500 2',
  vergleich: 'M12 4v16M7 20h10M4 8h16M4 8l-2 6h5zM20 8l-3 6h5zM12 4l-1 4h2z',
  person: 'M12 4a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM5 20c0-4 3-6.500 7-6.500s7 2.500 7 6.500z',
  buch: 'M4 5c3-1.200 5.500-1 8 .8 2.500-1.800 5-2 8-.8v14c-3-1.200-5.500-1-8 .8-2.500-1.800-5-2-8-.8zM12 5.800v14',
} as const;

const KATEGORIE: Record<CategoryId, string> = {
  kultur:
    'M12 12.200a1.500 1.500 0 1 1 1.500 1.500c-2.500.3-4.500-1.200-4.300-3.700C9.500 7 13 5.700 15.700 7.200c3 1.700 3.300 6 .8 8.600-3 3.100-8.200 2.600-10.500-1.100C4 11.300 5 7 8 4.500',
  kommunikation:
    'M5 3.500h14v17H5zM8 7.500h3l-1.500 2zM13 7.500h3l-1.500 2zM8 12h3l-1.500 2zM13 12h3l-1.500 2zM8 16.500h3',
  rechnen:
    'M7 7h10v10H7zM10 10h4v4h-4zM9 7V3.500M15 7V3.500M9 20.500V17M15 20.500V17M7 9H3.500M7 15H3.500M20.500 9H17M20.500 15H17',
  wissen: 'M12 3v3M12 6l-5.500 15M12 6l5.500 15M8.700 15c2 1.300 4.600 1.300 6.600 0',
  medizin: 'M4 10h16c0 4.500-2.500 7-5 8v2.500H9V18c-2.500-1-5-3.500-5-8zM13 10l5-7 1.700 1.200L16 10',
  energie:
    'M12 21c-4 0-6.500-2.600-6.500-6 0-4.500 4-6 4.500-12 3.500 2 5 5 4.700 7.500 1-.5 1.600-1.300 1.800-2.500C18 10 18.500 12.500 18.500 15c0 3.400-2.500 6-6.500 6zM12 21c-1.700-1-2.500-2.300-2.500-4 0-1.600 1.200-2.700 2.500-4.500 1.300 1.800 2.500 2.900 2.500 4.500 0 1.700-.8 3-2.500 4z',
  material:
    'M12 2.500 19 7v10l-7 4.500L5 17V7zM12 2.500v7M5 7l7 2.500L19 7M12 9.500 8 17M12 9.500l4 7.500M5 17l3 0h8l3 0',
  werkzeug:
    'M12 2.500c3.500 4 6.500 8.500 6.500 12.500 0 3.800-2.700 6.500-6.500 6.500S5.500 18.800 5.500 15C5.500 11 8.500 6.500 12 2.500zM12 2.500 10 10l4.500 3.500L10 21M10 10l-4 3M14.500 13.500l4 1',
  textil:
    'M7 3v5M7 11v10M12 3v10M12 16v5M17 3v5M17 11v10M3 7h2M9 7h6M19 7h2M3 12.500h7M14 12.500h7M3 18h2M9 18h6M19 18h2',
  nahrung:
    'M12 21V9M12 9c-2-1.500-2-4 0-6 2 2 2 4.500 0 6zM12 13.500c-2.800 0-4.500-1.500-4.700-4.200 2.700.2 4.500 1.500 4.700 4.200zM12 13.500c2.800 0 4.500-1.500 4.700-4.200-2.700.2-4.500 1.500-4.700 4.200zM12 18c-2.800 0-4.500-1.500-4.700-4.200 2.700.2 4.500 1.500 4.700 4.200zM12 18c2.800 0 4.500-1.500 4.700-4.200-2.700.2-4.500 1.500-4.700 4.200z',
  bauen: 'M3 20.500V9h18v11.500h-5V17a4 4 0 0 0-8 0v3.500zM3 9V5h18v4M8 5v4M13 5v4M17.500 5v4',
  verkehr:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM12 3v6.800M12 14.200V21M3 12h6.800M14.200 12H21M5.600 5.600l4.800 4.800M13.600 13.600l4.800 4.800M18.400 5.600l-4.800 4.800M10.400 13.600l-4.800 4.800',
};

export type IconName = keyof typeof PFADE;

interface Props {
  name: IconName;
  size?: number;
  /** Flächig gefüllt (z. B. aktives Lesezeichen) */
  voll?: boolean;
  /** Beschriftung, wenn das Zeichen allein steht */
  title?: string;
  className?: string;
}

export function Icon({ name, size = 20, voll = false, title, className }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill={voll ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinejoin="miter"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title && <title>{title}</title>}
      <path d={PFADE[name]} />
    </svg>
  );
}

export function KategorieIcon({
  id,
  size = 20,
  className,
}: {
  id: CategoryId;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      <path d={KATEGORIE[id]} />
    </svg>
  );
}

/** Rohpfade für den Canvas-Renderer des Baums */
export const KATEGORIE_PFADE = KATEGORIE;
