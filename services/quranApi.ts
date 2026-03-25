/**
 * Quran.com API v4 Service Layer
 */

const BASE_URL = 'https://api.quran.com/api/v4';

export interface Recitation {
  id: number;
  reciter_name: string;
  style: string | null;
  translated_name: {
    name: string;
    language_name: string;
  };
}

export interface Chapter {
  id: number;
  revelation_place: string;
  revelation_order: number;
  bismillah_pre: boolean;
  name_simple: string;
  name_complex: string;
  name_arabic: string;
  verses_count: number;
  pages: number[];
  translated_name: {
    language_name: string;
    name: string;
  };
}

export interface AudioFile {
  id: number;
  chapter_id: number;
  file_size: number;
  format: string;
  audio_url: string;
}

export interface Verse {
  id: number;
  verse_key: string;
  text_uthmani: string;
}

/** Fetch all available reciters */
export async function getRecitations(): Promise<Recitation[]> {
  const res = await fetch(`${BASE_URL}/resources/recitations`);
  const data = await res.json();
  return data.recitations;
}

/** Fetch all 114 chapters/surahs */
export async function getChapters(): Promise<Chapter[]> {
  const res = await fetch(`${BASE_URL}/chapters`);
  const data = await res.json();
  return data.chapters;
}

/** Fetch audio URL for a specific reciter's chapter recitation */
export async function getChapterAudio(reciterId: number, chapterId: number): Promise<AudioFile | null> {
  const res = await fetch(`${BASE_URL}/chapter_recitations/${reciterId}`);
  const data = await res.json();
  const audioFile = data.audio_files.find((f: AudioFile) => f.chapter_id === chapterId);
  return audioFile || null;
}

/** Fetch all chapter recitations for a reciter (for next/prev navigation) */
export async function getAllChapterAudios(reciterId: number): Promise<AudioFile[]> {
  const res = await fetch(`${BASE_URL}/chapter_recitations/${reciterId}`);
  const data = await res.json();
  return data.audio_files;
}

/** Fetch Uthmani text for a chapter */
export async function getVerses(chapterNumber: number): Promise<Verse[]> {
  const res = await fetch(`${BASE_URL}/quran/verses/uthmani?chapter_number=${chapterNumber}`);
  const data = await res.json();
  return data.verses;
}

/** Word-level data from Quran.com API */
export interface WordInfo {
  id: number;
  position: number;
  text_uthmani: string;
  char_type_name: 'word' | 'end' | 'pause';
}

/** Verse with individual words */
export interface VerseWithWords {
  id: number;
  verse_key: string;
  verse_number: number;
  text_uthmani: string;
  words: WordInfo[];
}

/** Fetch verses with word-by-word data for highlighting */
export async function getVersesWithWords(chapterNumber: number): Promise<VerseWithWords[]> {
  const allVerses: VerseWithWords[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const res = await fetch(
      `${BASE_URL}/verses/by_chapter/${chapterNumber}?language=ar&words=true&word_fields=text_uthmani&per_page=50&page=${page}`
    );
    const data = await res.json();
    totalPages = data.pagination.total_pages;

    for (const verse of data.verses) {
      allVerses.push({
        id: verse.id,
        verse_key: verse.verse_key,
        verse_number: verse.verse_number,
        text_uthmani: verse.text_uthmani,
        words: verse.words
          .filter((w: any) => w.char_type_name === 'word')
          .map((w: any) => ({
            id: w.id,
            position: w.position,
            text_uthmani: w.text_uthmani,
            char_type_name: w.char_type_name,
          })),
      });
    }
    page++;
  }

  return allVerses;
}

/** Search API */
export interface SearchResult {
  verse_key: string;
  text: string;
  translations: { text: string }[];
}

export interface SearchResponse {
  search: {
    query: string;
    total_results: number;
    current_page: number;
    total_pages: number;
    results: SearchResult[];
  };
}

export async function searchQuran(query: string): Promise<SearchResult[]> {
  try {
    const normalizedQuery = normalizeArabicText(query);
    console.log("Searching for:", normalizedQuery);
    // Remove language=ar to be broader (Uthmani vs Simple text)
    const res = await fetch(`${BASE_URL}/search?q=${encodeURIComponent(normalizedQuery)}&size=20&page=1`);
    const data: SearchResponse = await res.json();
    console.log("Search Results Count:", data.search?.total_results || 0);
    return data.search?.results || [];
  } catch (error) {
    console.error("Quran search error:", error);
    return [];
  }
}

/** Helper to remove Tashkeel (diacritics) and normalize Arabic chars for better search matching */
export function normalizeArabicText(text: string): string {
  if (!text) return "";
  return text
    .replace(/[\u064B-\u0652\u0670]/g, '') // Remove Tashkeel
    .replace(/[أإآ]/g, 'ا')              // Normalize Alef
    .replace(/ة/g, 'ه')                  // Normalize Teh Marbuta
    .replace(/ى/g, 'ي')                  // Normalize Alef Maksura
    .trim();
}

/** Fetch specific page for a verse key (e.g. "2:255") */
export async function getVersePage(verseKey: string): Promise<number | null> {
  try {
    const res = await fetch(`${BASE_URL}/verses/by_key/${verseKey}?fields=page_number`);
    const data = await res.json();
    return data.verse?.page_number || null;
  } catch (error) {
    console.error("Failed to fetch verse page:", error);
    return null;
  }
}
