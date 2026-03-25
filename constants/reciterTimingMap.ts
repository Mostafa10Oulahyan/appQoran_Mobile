/**
 * Maps Quran.com API reciter IDs → quran-align timing JSON asset filenames.
 * Only reciters with pre-generated word-level timing data are listed.
 */

export interface ReciterTimingEntry {
  /** Quran.com API reciter ID */
  quranComId: number;
  /** quran-align JSON filename (without .json) */
  alignFileName: string;
}

/** Map of reciter ID → timing file name */
const RECITER_TIMING_MAP: Record<number, string> = {
  1: 'Abdul_Basit_Mujawwad_128kbps',
  2: 'Abdul_Basit_Murattal_64kbps',
  3: 'Abdurrahmaan_As-Sudais_192kbps',
  4: 'Abu_Bakr_Ash-Shaatree_128kbps',
  5: 'Hani_Rifai_192kbps',
  6: 'Husary_64kbps',
  7: 'Alafasy_128kbps',
  8: 'Minshawy_Mujawwad_192kbps',
  9: 'Minshawy_Murattal_128kbps',
  10: 'Saood_ash-Shuraym_128kbps',
  11: 'Mohammad_al_Tablaway_128kbps',
  12: 'Husary_Muallim_128kbps',
};

/** Check if a reciter has word-level timing data */
export function hasWordTiming(reciterId: number): boolean {
  return reciterId in RECITER_TIMING_MAP;
}

/** Get the timing file name for a reciter */
export function getTimingFileName(reciterId: number): string | null {
  return RECITER_TIMING_MAP[reciterId] || null;
}

export default RECITER_TIMING_MAP;
