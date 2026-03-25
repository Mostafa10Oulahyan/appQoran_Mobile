import { useState, useEffect } from 'react';
import * as BookmarkService from '../services/bookmarkService';
import { Bookmark } from '../services/bookmarkService';

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);

  // Load bookmarks on mount
  useEffect(() => {
    loadBookmarks();
  }, []);

  const loadBookmarks = async () => {
    setLoading(true);
    const data = await BookmarkService.getBookmarks();
    setBookmarks(data);
    setLoading(false);
  };

  const addBookmark = async (bookmark: Bookmark) => {
    await BookmarkService.addBookmark(bookmark);
    await loadBookmarks(); // Refresh state
  };

  const removeBookmark = async (surahId: number, ayahNumber: number) => {
    await BookmarkService.removeBookmark(surahId, ayahNumber);
    await loadBookmarks(); // Refresh state
  };

  const isBookmarked = (surahId: number, ayahNumber: number) => {
    return bookmarks.some(b => b.surah_id === surahId && b.ayah_number === ayahNumber);
  };

  const getBookmarkByPage = (pageNumber: number) => {
    return bookmarks.find(b => b.page_number === pageNumber);
  };

  // Special case for Quran app: checking if a PAGE is bookmarked
  const isPageBookmarked = (pageNumber: number) => {
    return bookmarks.some(b => b.page_number === pageNumber);
  };

  const removeBookmarkByPage = async (pageNumber: number) => {
    const bookmark = bookmarks.find(b => b.page_number === pageNumber);
    if (bookmark) {
      await removeBookmark(bookmark.surah_id, bookmark.ayah_number);
    }
  };

  return {
    bookmarks,
    loading,
    refreshBookmarks: loadBookmarks,
    addBookmark,
    removeBookmark,
    isBookmarked,
    isPageBookmarked,
    getBookmarkByPage,
    removeBookmarkByPage
  };
}
