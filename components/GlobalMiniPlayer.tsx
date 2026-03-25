import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useRouter, useSegments, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Palette } from '@/constants/theme';
import { useAudio } from '@/context/AudioContext';

export default function GlobalMiniPlayer() {
  const router = useRouter();
  const segments = useSegments();
  const { audioState, togglePlayPause, stopAudio } = useAudio();
  const { bottom: bottomInset } = useSafeAreaInsets();

  const slideAnim = useRef(new Animated.Value(80)).current;

  const pathname = usePathname();
  // Hide mini player on the main player screen but show it elsewhere
  // Using multiple checks for robustness across different device environments
  const isOnPlayerScreen = 
    pathname.includes('/player') || 
    (segments as string[]).includes('player') || 
    (segments as string[]).includes('(listen)');

  // Diagnostic log for the user to help us refine if it still shows
  useEffect(() => {
    if (isOnPlayerScreen) {
      console.log('[DEBUG] MiniPlayer detected Player Screen. Path:', pathname, 'Segments:', segments);
    }
  }, [isOnPlayerScreen, pathname, segments]);

  const shouldShow = !!audioState.currentChapterId && !isOnPlayerScreen;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: shouldShow ? 0 : 80,
      useNativeDriver: true,
      friction: 8,
      tension: 60,
    }).start();
  }, [shouldShow, slideAnim]);

  const handlePress = () => {
    if (!audioState.currentChapterId) return;
    router.push({
      pathname: '/listen/player',
      params: {
        reciterId: audioState.currentReciterId || '1',
        reciterName: audioState.currentReciterName || '',
        chapterId: audioState.currentChapterId,
        chapterName: audioState.currentChapterName || '',
        chapterArabic: audioState.currentChapterArabic || '',
        versesCount: '',
      },
    });
  };

  const progress =
    audioState.duration > 0
      ? audioState.position / audioState.duration
      : 0;

  if (!audioState.currentChapterId) return null;

  return (
    <Animated.View
      style={[styles.container, { bottom: bottomInset, transform: [{ translateY: slideAnim }] }]}
    >
      {/* Progress bar at top */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { flex: progress }]} />
        <View style={{ flex: 1 - progress }} />
      </View>

      <View style={styles.content}>
        {/* Tappable area to go to player */}
        <TouchableOpacity
          style={styles.touchArea}
          onPress={handlePress}
          activeOpacity={0.85}
        >
          {/* Icon */}
          <View style={styles.iconBg}>
            <Ionicons name="headset" size={18} color={Palette.calmSage} />
          </View>

          {/* Info */}
          <View style={styles.info}>
            <Text style={styles.arabic} numberOfLines={1}>
              {audioState.currentChapterArabic}
            </Text>
            <Text style={styles.reciter} numberOfLines={1}>
              {audioState.currentReciterArabic || audioState.currentReciterName}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Play / Pause */}
        <TouchableOpacity
          style={styles.playBtn}
          onPress={togglePlayPause}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name={audioState.isPlaying ? 'pause' : 'play'}
            size={22}
            color={Palette.pureWhite}
            style={audioState.isPlaying ? undefined : { marginLeft: 2 }}
          />
        </TouchableOpacity>

        {/* Close / Stop */}
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={stopAudio}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={18} color={Palette.mistGrey} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#1a2326',
    borderTopWidth: 1,
    borderTopColor: 'rgba(130,155,140,0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 12,
    zIndex: 999,
  },
  progressBar: {
    height: 2,
    flexDirection: 'row',
  },
  progressFill: {
    height: 2,
    backgroundColor: Palette.calmSage,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  touchArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(130,155,140,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
  },
  arabic: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 1,
  },
  reciter: {
    fontSize: 11,
    color: Palette.mistGrey,
  },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.calmSage,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
