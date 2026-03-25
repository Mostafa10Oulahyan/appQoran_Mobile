/**
 * Word Timing Service
 * Loads quran-align word-level timing data for a given reciter + chapter.
 * Data format: [word_start_idx, word_end_idx, start_ms, end_ms]
 */

import { getTimingFileName, hasWordTiming } from '@/constants/reciterTimingMap';

/** Raw segment from quran-align: [wordStart, wordEnd, startMs, endMs] */
type RawSegment = [number, number, number, number];

/** Raw entry from quran-align JSON */
interface RawTimingEntry {
  surah: number;
  ayah: number;
  segments: RawSegment[];
  stats?: {
    insertions: number;
    deletions: number;
    transpositions: number;
  };
}

/** Normalized word-level segment */
export interface WordSegment {
  wordStart: number;  // 0-based index of first word
  wordEnd: number;    // 0-based index AFTER last word
  startMs: number;    // Start timestamp in ms
  endMs: number;      // End timestamp in ms
}

/** Normalized verse timing entry */
export interface VerseTiming {
  surah: number;
  ayah: number;
  segments: WordSegment[];
}

// Static require map for all timing JSON files
// React Native requires static require() calls for bundling
const TIMING_FILES: Record<string, any> = {
  'Abdul_Basit_Mujawwad_128kbps': require('@/assets/timing/Abdul_Basit_Mujawwad_128kbps.json'),
  'Abdul_Basit_Murattal_64kbps': require('@/assets/timing/Abdul_Basit_Murattal_64kbps.json'),
  'Abdurrahmaan_As-Sudais_192kbps': require('@/assets/timing/Abdurrahmaan_As-Sudais_192kbps.json'),
  'Abu_Bakr_Ash-Shaatree_128kbps': require('@/assets/timing/Abu_Bakr_Ash-Shaatree_128kbps.json'),
  'Alafasy_128kbps': require('@/assets/timing/Alafasy_128kbps.json'),
  'Hani_Rifai_192kbps': require('@/assets/timing/Hani_Rifai_192kbps.json'),
  'Husary_64kbps': require('@/assets/timing/Husary_64kbps.json'),
  'Husary_Muallim_128kbps': require('@/assets/timing/Husary_Muallim_128kbps.json'),
  'Minshawy_Mujawwad_192kbps': require('@/assets/timing/Minshawy_Mujawwad_192kbps.json'),
  'Minshawy_Murattal_128kbps': require('@/assets/timing/Minshawy_Murattal_128kbps.json'),
  'Mohammad_al_Tablaway_128kbps': require('@/assets/timing/Mohammad_al_Tablaway_128kbps.json'),
  'Saood_ash-Shuraym_128kbps': require('@/assets/timing/Saood_ash-Shuraym_128kbps.json'),
};

// In-memory cache: reciterId → { surah:ayah → VerseTiming }
const cache: Map<number, Map<string, VerseTiming>> = new Map();

/** Parse raw quran-align data into normalized format */
function parseRawData(raw: RawTimingEntry[]): Map<string, VerseTiming> {
  const map = new Map<string, VerseTiming>();
  for (const entry of raw) {
    const key = `${entry.surah}:${entry.ayah}`;
    map.set(key, {
      surah: entry.surah,
      ayah: entry.ayah,
      segments: (entry.segments || []).map((seg: RawSegment) => ({
        wordStart: seg[0],
        wordEnd: seg[1],
        startMs: seg[2],
        endMs: seg[3],
      })),
    });
  }
  return map;
}

/** Load ALL timing data for a reciter (cached) */
function loadReciterData(reciterId: number): Map<string, VerseTiming> | null {
  // Return from cache
  if (cache.has(reciterId)) {
    return cache.get(reciterId)!;
  }

  if (!hasWordTiming(reciterId)) {
    return null;
  }

  const fileName = getTimingFileName(reciterId)!;
  const rawData = TIMING_FILES[fileName];

  if (!rawData) {
    console.warn(`Timing data not found for: ${fileName}`);
    return null;
  }

  const parsed = parseRawData(rawData as RawTimingEntry[]);
  cache.set(reciterId, parsed);
  return parsed;
}

/**
 * Get word timing data for a specific reciter + chapter.
 * Returns an array of VerseTiming for all ayahs in the chapter, sorted by ayah.
 * Returns null if timing data is unavailable for this reciter.
 */
export function getChapterWordTimings(
  reciterId: number,
  chapterNumber: number
): VerseTiming[] | null {
  const data = loadReciterData(reciterId);
  if (!data) return null;

  const results: VerseTiming[] = [];
  // Iterate all possible ayahs (max 286 for Al-Baqarah)
  for (let ayah = 1; ayah <= 300; ayah++) {
    const key = `${chapterNumber}:${ayah}`;
    const entry = data.get(key);
    if (entry) {
      results.push(entry);
    } else if (results.length > 0) {
      // No more ayahs for this chapter
      break;
    }
  }

  return results.length > 0 ? results : null;
}

/**
 * Get word timing for a single verse.
 */
export function getVerseWordTiming(
  reciterId: number,
  chapterNumber: number,
  ayahNumber: number
): VerseTiming | null {
  const data = loadReciterData(reciterId);
  if (!data) return null;

  return data.get(`${chapterNumber}:${ayahNumber}`) || null;
}
