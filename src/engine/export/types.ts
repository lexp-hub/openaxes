/**
 * @fileoverview User-configurable export visibility options shared across
 * OpenAxes PNG posters (Horizontal / Vertical / Compact), Social Carousel ZIP,
 * and reliable binary PDF export.
 */

export interface ExportOptions {
  showAxes: boolean;
  showEmblems: boolean;
  showValues: boolean;
  showCompass: boolean;
  showThinkersStates: boolean;
  showGovCabinet: boolean;
  showArchiveTests: boolean;
  showQr: boolean;
}

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  showAxes: true,
  showEmblems: true,
  showValues: true,
  showCompass: true,
  showThinkersStates: true,
  showGovCabinet: true,
  showArchiveTests: true,
  showQr: true,
};

export interface ExportOptionMeta {
  key: keyof ExportOptions;
  label_en: string;
  label_it: string;
  label_pl: string;
}

export const EXPORT_OPTION_LIST: ExportOptionMeta[] = [
  { key: 'showAxes', label_en: '12 Axes', label_it: '12 Assi', label_pl: '12 Osi' },
  { key: 'showEmblems', label_en: '8 Emblems', label_it: '8 Emblemi', label_pl: '8 Emblematów' },
  { key: 'showValues', label_en: 'Values', label_it: 'Valori', label_pl: 'Wartości' },
  { key: 'showCompass', label_en: 'Compass', label_it: 'Bussola', label_pl: 'Kompas' },
  { key: 'showThinkersStates', label_en: 'Thinkers & States', label_it: 'Pensatori e Stati', label_pl: 'Myśliciele i państwa' },
  { key: 'showGovCabinet', label_en: 'Gov & Cabinet', label_it: 'Governo e Gabinetto', label_pl: 'Ustrój i gabinet' },
  { key: 'showArchiveTests', label_en: 'Archive Tests', label_it: 'Test Archivio', label_pl: 'Testy Archiwum' },
  { key: 'showQr', label_en: 'QR Code', label_it: 'QR Code', label_pl: 'Kod QR' },
];
