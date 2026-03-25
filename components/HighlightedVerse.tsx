/**
 * HighlightedVerse Component
 * Renders a verse with per-word highlighting based on audio sync state.
 * Active word: bright white + green glow
 * Past words: faded opacity
 * Future words: grey
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Palette } from '@/constants/theme';
import { WordState } from '@/hooks/useWordHighlight';
import { WordInfo } from '@/services/quranApi';

interface HighlightedVerseProps {
  /** Array of word objects for this verse */
  words: WordInfo[];
  /** Verse number (e.g. 1, 2, 3) */
  verseNumber: number;
  /** Index of this verse in the list (0-based) */
  verseIndex: number;
  /** Function to get the state of a word */
  getWordState: (verseIndex: number, wordIndex: number) => WordState;
  /** Whether the player is active / timing is available */
  isHighlighting: boolean;
}

const WORD_STYLES: Record<WordState, object> = {
  active: {
    color: Palette.pureWhite,
    backgroundColor: 'rgba(130, 155, 140, 0.35)',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  past: {
    color: Palette.pureWhite,
    opacity: 0.4,
  },
  future: {
    color: Palette.mistGrey,
    opacity: 0.65,
  },
};

export default function HighlightedVerse({
  words,
  verseNumber,
  verseIndex,
  getWordState,
  isHighlighting,
}: HighlightedVerseProps) {
  return (
    <Text style={styles.verseLine}>
      {words.map((word, wordIdx) => {
        const state = isHighlighting ? getWordState(verseIndex, wordIdx) : 'future';
        const isActive = state === 'active';

        return (
          <Text key={word.id || wordIdx}>
            {isActive ? (
              <View style={styles.activeWordContainer}>
                <Text style={[styles.wordText, styles.activeWord]}>
                  {word.text_uthmani}
                </Text>
              </View>
            ) : (
              <Text
                style={[
                  styles.wordText,
                  state === 'past' && styles.pastWord,
                  state === 'future' && styles.futureWord,
                ]}
              >
                {word.text_uthmani}
              </Text>
            )}
            <Text style={styles.wordSpace}> </Text>
          </Text>
        );
      })}
      <Text style={styles.verseNumber}>﴿{verseNumber}﴾</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  verseLine: {
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 52,
    marginBottom: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  wordText: {
    fontSize: 24,
    fontWeight: '400',
    color: Palette.pureWhite,
  },
  wordSpace: {
    fontSize: 24,
  },
  activeWordContainer: {
    backgroundColor: 'rgba(130, 155, 140, 0.35)',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  activeWord: {
    color: Palette.pureWhite,
    fontWeight: '600',
    textShadowColor: 'rgba(130, 155, 140, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  pastWord: {
    opacity: 0.4,
  },
  futureWord: {
    color: Palette.mistGrey,
    opacity: 0.65,
  },
  verseNumber: {
    fontSize: 16,
    color: Palette.calmSage,
    fontWeight: '600',
  },
});
