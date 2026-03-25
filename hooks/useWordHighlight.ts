/**
 * useWordHighlight Hook
 * Syncs audio position (ms) with word-level timing data to determine
 * which verse/word is currently active, past, or future.
 */

import { useMemo, useCallback } from 'react';
import { VerseTiming, WordSegment } from '@/services/wordTimingService';

export type WordState = 'past' | 'active' | 'future';

export interface WordHighlightResult {
  /** Index of the currently active verse (0-based) */
  activeVerseIndex: number;
  /** Index of the currently active word within the verse (0-based), -1 if between words */
  activeWordIndex: number;
  /** Get the display state of a specific word */
  getWordState: (verseIndex: number, wordIndex: number) => WordState;
  /** Whether timing data is available */
  hasTimingData: boolean;
}

/**
 * Hook to compute word highlighting state from audio position and timing data.
 *
 * @param positionMs Current audio playback position in milliseconds
 * @param verseTimings Array of VerseTiming, one per ayah, from wordTimingService
 * @param isPlaying Whether audio is currently playing
 */
export function useWordHighlight(
  positionMs: number,
  verseTimings: VerseTiming[] | null,
  isPlaying: boolean
): WordHighlightResult {
  // Build a flat, sorted list of all segments with their verse index reference
  const flatSegments = useMemo(() => {
    if (!verseTimings) return [];

    const segments: Array<{
      verseIndex: number;
      wordStart: number;
      wordEnd: number;
      startMs: number;
      endMs: number;
    }> = [];

    verseTimings.forEach((vt, verseIdx) => {
      vt.segments.forEach((seg) => {
        segments.push({
          verseIndex: verseIdx,
          wordStart: seg.wordStart,
          wordEnd: seg.wordEnd,
          startMs: seg.startMs,
          endMs: seg.endMs,
        });
      });
    });

    // Sort by start time
    segments.sort((a, b) => a.startMs - b.startMs);
    return segments;
  }, [verseTimings]);

  // Find the active segment based on current position
  const { activeVerseIndex, activeWordIndex } = useMemo(() => {
    if (!flatSegments.length || !isPlaying) {
      return { activeVerseIndex: -1, activeWordIndex: -1 };
    }

    // Binary search for the active segment
    let lo = 0;
    let hi = flatSegments.length - 1;
    let activeSegIndex = -1;

    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const seg = flatSegments[mid];

      if (positionMs >= seg.startMs && positionMs < seg.endMs) {
        activeSegIndex = mid;
        break;
      } else if (positionMs < seg.startMs) {
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }

    if (activeSegIndex === -1) {
      // Not in any segment — find the closest previous segment
      for (let i = flatSegments.length - 1; i >= 0; i--) {
        if (flatSegments[i].startMs <= positionMs) {
          return {
            activeVerseIndex: flatSegments[i].verseIndex,
            activeWordIndex: -1,
          };
        }
      }
      return { activeVerseIndex: 0, activeWordIndex: -1 };
    }

    const activeSeg = flatSegments[activeSegIndex];
    return {
      activeVerseIndex: activeSeg.verseIndex,
      activeWordIndex: activeSeg.wordStart,
    };
  }, [positionMs, flatSegments, isPlaying]);

  // Determine word state based on verse/word index relative to the active position
  const getWordState = useCallback(
    (verseIndex: number, wordIndex: number): WordState => {
      if (!flatSegments.length || activeVerseIndex === -1) {
        return 'future';
      }

      // Verse is before active verse → past
      if (verseIndex < activeVerseIndex) {
        return 'past';
      }

      // Verse is after active verse → future
      if (verseIndex > activeVerseIndex) {
        return 'future';
      }

      // Same verse — compare word indices
      if (activeWordIndex === -1) {
        // Between words in this verse — show all as past (verse has been reached)
        return 'past';
      }

      if (wordIndex < activeWordIndex) {
        return 'past';
      } else if (wordIndex === activeWordIndex) {
        return 'active';
      } else {
        return 'future';
      }
    },
    [activeVerseIndex, activeWordIndex, flatSegments]
  );

  return {
    activeVerseIndex,
    activeWordIndex,
    getWordState,
    hasTimingData: flatSegments.length > 0,
  };
}
