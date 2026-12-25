/** Sprachneutrale Vokabulare. Anzeigenamen stehen in content/vokabular.yaml. */

export const CATEGORIES = [
  'kultur',
  'kommunikation',
  'rechnen',
  'wissen',
  'medizin',
  'energie',
  'material',
  'werkzeug',
  'textil',
  'nahrung',
  'bauen',
  'verkehr',
] as const;
export type CategoryId = (typeof CATEGORIES)[number];

export const REGIONS = [
  'ostafrika',
  'suedafrika',
  'westafrika',
  'nordafrika',
  'westasien',
  'zentralasien',
  'suedasien',
  'ostasien',
  'suedostasien',
  'ozeanien',
  'europa',
  'nordamerika',
  'mesoamerika',
  'suedamerika',
  'weltraum',
] as const;
export type RegionId = (typeof REGIONS)[number];

/** Welche Art von Neuerung liegt vor? Die Unterscheidung ist Teil der Erzählung. */
export const KINDS = ['erfindung', 'entdeckung', 'weiterentwicklung', 'verbreitung', 'skalierung'] as const;
export type KindId = (typeof KINDS)[number];

/**
 * Beziehungstypen im Technologiebaum:
 * - technisch:  ohne das eine funktioniert das andere nicht (technische Voraussetzung)
 * - historisch: Zusammenhang ist durch Quellen belegt
 * - parallel:   unabhängige oder gleichzeitige Entwicklung, ungerichtet
 * - plausibel:  naheliegender, aber nicht gesicherter Einfluss
 */
export const LINK_TYPES = ['technisch', 'historisch', 'parallel', 'plausibel'] as const;
export type LinkType = (typeof LINK_TYPES)[number];

export const EPOCHS = [
  'schlag',
  'feuer',
  'gefuege',
  'saat',
  'erz',
  'eisen',
  'antike',
  'wege',
  'druck',
  'mass',
  'dampf',
  'strom',
  'band',
  'rechnen',
  'orbit',
  'netz',
  'silizium',
] as const;
export type EpochId = (typeof EPOCHS)[number];
