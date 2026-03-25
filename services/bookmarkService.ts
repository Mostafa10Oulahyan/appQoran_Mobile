import AsyncStorage from '@react-native-async-storage/async-storage';

const BOOKMARKS_KEY = '@qoran_app_bookmarks';
const LAST_READ_KEY = '@qoran_app_last_read';

export interface Bookmark {
  surah_id: number;
  ayah_number: number;
  page_number?: number;
  surah_name_ar?: string;
  timestamp: number;
}

/**
 * Get all saved bookmarks from AsyncStorage
 */
export async function getBookmarks(): Promise<Bookmark[]> {
  try {
    const jsonValue = await AsyncStorage.getItem(BOOKMARKS_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.error('Error loading bookmarks:', e);
    return [];
  }
}

/**
 * Add a new bookmark. Prevents duplicates by surah_id and ayah_number.
 */
export async function addBookmark(bookmark: Bookmark): Promise<void> {
  try {
    const bookmarks = await getBookmarks();
    
    // Check for duplicates
    const alreadyExists = bookmarks.some(
      (b) => b.surah_id === bookmark.surah_id && b.ayah_number === bookmark.ayah_number
    );
    
    if (!alreadyExists) {
      const updatedBookmarks = [bookmark, ...bookmarks];
      await AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updatedBookmarks));
    }
  } catch (e) {
    console.error('Error adding bookmark:', e);
    throw e;
  }
}

/**
 * Remove a specific bookmark
 */
export async function removeBookmark(surahId: number, ayahNumber: number): Promise<void> {
  try {
    const bookmarks = await getBookmarks();
    const updatedBookmarks = bookmarks.filter(
      (b) => !(b.surah_id === surahId && b.ayah_number === ayahNumber)
    );
    await AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updatedBookmarks));
  } catch (e) {
    console.error('Error removing bookmark:', e);
    throw e;
  }
}

/**
 * Check if a specific ayah is bookmarked
 */
export async function isBookmarked(surahId: number, ayahNumber: number): Promise<boolean> {
  try {
    const bookmarks = await getBookmarks();
    return bookmarks.some(
      (b) => b.surah_id === surahId && b.ayah_number === ayahNumber
    );
  } catch (e) {
    return false;
  }
}

/**
 * Save the last read page
 */
export async function setLastRead(page: number): Promise<void> {
  try {
    await AsyncStorage.setItem(LAST_READ_KEY, page.toString());
  } catch (e) {
    console.error('Error saving last read:', e);
  }
}

/**
 * Get the last read page
 */
export async function getLastRead(): Promise<number | null> {
  try {
    const value = await AsyncStorage.getItem(LAST_READ_KEY);
    return value != null ? parseInt(value) : null;
  } catch (e) {
    return null;
  }
}

/**
 * Clear all bookmarks (for testing)
 */
export async function clearBookmarks(): Promise<void> {
  try {
    await AsyncStorage.removeItem(BOOKMARKS_KEY);
  } catch (e) {
    console.error('Error clearing bookmarks:', e);
  }
}
