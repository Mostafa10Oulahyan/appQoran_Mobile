import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  ScrollView,
  ActivityIndicator,
  Image,
  Share,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';
import { Palette } from '@/constants/theme';
import CustomSlider from '@/components/ui/CustomSlider';
import { getChapterAudio, getVerses, Verse, getAllChapterAudios, getChapters } from '@/services/quranApi';
import { useAudio } from '@/context/AudioContext';

const { width, height } = Dimensions.get('window');

export default function PlayerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    reciterId: string;
    reciterName: string;
    chapterId: string;
    chapterName: string;
    chapterArabic: string;
    versesCount: string;
    reciterArabic: string;
  }>();

  const { 
    audioState, 
    setAudioState, 
    sound: globalSound, 
    setSound: setGlobalSound, 
    togglePlayPause, 
    seekTo, 
    stopAudio,
    setIsAutoNext,
    setIsRepeat,
    playNextChapter,
    playPreviousChapter
  } = useAudio();
  
  const [isLoading, setIsLoading] = useState(true);
  const [showVerses, setShowVerses] = useState(false);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [versesLoading, setVersesLoading] = useState(false);

  const slideAnim = useRef(new Animated.Value(0)).current;
  const versesSlide = useRef(new Animated.Value(height)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Waveform animation
  const waveAnims = useRef(
    Array.from({ length: 30 }, () => new Animated.Value(0.3))
  ).current;

  useEffect(() => {
    loadAudio();
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    // Update global context with metadata
    // Update global context with metadata (except ID which we sync after load)
    setAudioState(prev => ({
      ...prev,
      currentChapterName: params.chapterName,
      currentChapterArabic: params.chapterArabic,
      currentReciterName: params.reciterName,
      currentReciterArabic: params.reciterArabic,
      currentReciterId: params.reciterId,
    }));

    return () => {
      // Audio cleanup handled globally or specifically if needed
    };
  }, [params.chapterId, params.reciterId]);

  useEffect(() => {
    if (audioState.isPlaying) {
      animateWaveform();
    }
  }, [audioState.isPlaying]);

  const animateWaveform = () => {
    const animations = waveAnims.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: Math.random() * 0.7 + 0.3,
            duration: 300 + Math.random() * 400,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: Math.random() * 0.3 + 0.1,
            duration: 300 + Math.random() * 400,
            useNativeDriver: true,
          }),
        ])
      )
    );
    Animated.parallel(animations).start();
  };

  const loadAudio = async () => {
    try {
      // Check if this exact chapter is already playing globally
      if (globalSound && audioState.currentChapterId === params.chapterId) {
        setIsLoading(false);
        return;
      }

      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });

      const audioFile = await getChapterAudio(
        parseInt(params.reciterId),
        parseInt(params.chapterId)
      );

      if (!audioFile) {
        console.error('No audio file found');
        setIsLoading(false);
        return;
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioFile.audio_url },
        { shouldPlay: true } // Start playing immediately on auto-next
      );

      // Sync ID to global context only AFTER successful load
      setAudioState(prev => ({ ...prev, currentChapterId: params.chapterId }));
      setGlobalSound(newSound); 
      setIsLoading(false);
    } catch (e) {
      console.error('Failed to load audio:', e);
      setIsLoading(false);
    }
  };

  // Sync URL params when global track changes (e.g. from Auto-Next)
  useEffect(() => {
    if (audioState.currentChapterId && audioState.currentChapterId !== params.chapterId) {
      router.setParams({
        chapterId: audioState.currentChapterId,
        chapterName: audioState.currentChapterName || '',
        chapterArabic: audioState.currentChapterArabic || '',
        versesCount: audioState.currentChapterVersesCount || '',
      });
    }
  }, [audioState.currentChapterId]);

  // Clean up handled by global AudioContext if needed, 
  // but we allow audio to persist while navigating in-app to support the Global Mini Player.
  useEffect(() => {
    return () => {
      // We no longer call stopAudio() here to support global playback
    };
  }, []);

  const handleShare = async () => {
    try {
      const audioFile = await getChapterAudio(
        parseInt(params.reciterId),
        parseInt(params.chapterId)
      );
      if (audioFile) {
        await Share.share({
          message: `استمع إلى ${params.chapterArabic} - ${params.chapterName}\n${audioFile.audio_url}`,
          title: `${params.chapterArabic} - ${params.reciterName}`,
        });
      }
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const skipForward = async () => {
    if (!globalSound) return;
    const newPos = Math.min(audioState.position + 10000, audioState.duration);
    await seekTo(newPos);
  };

  const skipBackward = async () => {
    if (!globalSound) return;
    const newPos = Math.max(audioState.position - 10000, 0);
    await seekTo(newPos);
  };

  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };



  const progressPercent = audioState.duration > 0 ? (audioState.position / audioState.duration) * 100 : 0;

  const toggleVerses = async () => {
    if (!showVerses) {
      setShowVerses(true);
      if (verses.length === 0) {
        setVersesLoading(true);
        try {
          const data = await getVerses(parseInt(params.chapterId));
          setVerses(data);
        } catch (e) {
          console.error('Failed to load verses:', e);
        }
        setVersesLoading(false);
      }
      Animated.spring(versesSlide, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(versesSlide, {
        toValue: height,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setShowVerses(false));
    }
  };

  return (
    <View style={styles.container}>
      {/* Background Gradient */}
      <LinearGradient
        colors={[Palette.calmSage, Palette.slateGrey, Palette.carbonBlack]}
        locations={[0, 0.35, 0.7]}
        style={styles.bgGradient}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Palette.pureWhite} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {audioState.isPlaying ? 'Now Playing' : 'Paused'}
        </Text>
        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
          <Ionicons name="share-outline" size={22} color={Palette.pureWhite} />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <Animated.View
        style={[
          styles.mainContent,
          {
            opacity: slideAnim,
            transform: [
              {
                translateY: slideAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
            ],
          },
        ]}
      >
        {/* Quran Book Icon */}
        <View style={styles.artworkContainer}>
          <View style={styles.artworkGlow} />
          <View style={styles.artwork}>
            <Image
              source={require('@/assets/images/quran-logo.png')}
              style={styles.artworkImage}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* Surah Info */}
        <View style={styles.surahInfo}>
          <Text style={styles.surahArabic}>{params.chapterArabic}</Text>
          <Text style={styles.surahName}>{params.chapterName}</Text>
          <Text style={styles.surahMeta}>
            Surah {params.chapterId} · {params.versesCount} verses
          </Text>
          <Text style={styles.reciterMeta}>
            {params.reciterArabic} · {params.reciterName}
          </Text>
        </View>

        {/* Waveform / Progress Section */}
        <View style={styles.progressSection}>
          <View style={styles.waveformContainer}>
            {waveAnims.map((anim, i) => {
              const isActive = (i / waveAnims.length) * 100 <= progressPercent;
              return (
                <Animated.View
                  key={i}
                  style={[
                    styles.waveBar,
                    {
                      backgroundColor: isActive
                        ? Palette.calmSage
                        : 'rgba(192, 201, 204, 0.25)',
                      transform: [
                        {
                          scaleY: audioState.isPlaying
                            ? anim
                            : isActive
                              ? 0.6
                              : 0.3,
                        },
                      ],
                    },
                  ]}
                />
              );
            })}
          </View>

          {/* Functional Slider */}
          <CustomSlider
            style={styles.slider}
            minimumValue={0}
            maximumValue={audioState.duration}
            value={audioState.position}
            onSlidingComplete={seekTo}
            minimumTrackTintColor={Palette.calmSage}
            maximumTrackTintColor="rgba(255, 255, 255, 0.2)"
            thumbTintColor={Palette.calmSage}
          />

          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatTime(audioState.position)}</Text>
            <Text style={styles.timeText}>{formatTime(audioState.duration)}</Text>
          </View>
        </View>

        {/* Controls */}
        <View style={styles.controlsContainer}>
          <TouchableOpacity
            style={styles.controlSideBtn}
            onPress={() => setIsAutoNext(!audioState.isAutoNext)}
          >
            <Ionicons
              name="shuffle"
              size={22}
              color={audioState.isAutoNext ? Palette.calmSage : Palette.mistGrey}
            />
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlSideBtn} onPress={skipBackward}>
            <View style={styles.skipBtnContent}>
              <Ionicons name="play-skip-back" size={24} color={Palette.pureWhite} />
              <Text style={styles.skipLabel}>-10</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.playBtnWrapper}>
            <TouchableOpacity
              style={styles.playBtn}
              onPress={togglePlayPause}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="large" color={Palette.pureWhite} />
              ) : (
                <Ionicons
                  name={audioState.isPlaying ? 'pause' : 'play'}
                  size={36}
                  color={Palette.pureWhite}
                  style={audioState.isPlaying ? undefined : { marginLeft: 4 }}
                />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.controlSideBtn} onPress={skipForward}>
            <View style={styles.skipBtnContent}>
              <Ionicons name="play-skip-forward" size={24} color={Palette.pureWhite} />
              <Text style={styles.skipLabel}>+10</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlSideBtn}
            onPress={() => setIsRepeat(!audioState.isRepeat)}
          >
            <Ionicons
              name="repeat"
              size={22}
              color={audioState.isRepeat ? Palette.calmSage : Palette.mistGrey}
            />
          </TouchableOpacity>
        </View>

        {/* Swipe to Read hint */}
        <TouchableOpacity style={styles.swipeHint} onPress={toggleVerses}>
          <Ionicons name="chevron-up" size={20} color={Palette.mistGrey} />
          <Text style={styles.swipeText}>Swipe to Read</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Verses Overlay */}
      {showVerses && (
        <Animated.View
          style={[
            styles.versesOverlay,
            { transform: [{ translateY: versesSlide }] },
          ]}
        >
          <LinearGradient
            colors={['rgba(27,34,37,0.95)', 'rgba(27,34,37,0.98)']}
            style={styles.versesGradient}
          >
            <View style={styles.versesHeader}>
              <View style={styles.versesHandle} />
              <Text style={styles.versesTitle}>
                {params.chapterName} ({params.chapterArabic})
              </Text>
              <Text style={styles.versesSub}>Surah {params.chapterId}</Text>
            </View>

            {versesLoading ? (
              <ActivityIndicator
                size="large"
                color={Palette.calmSage}
                style={{ marginTop: 40 }}
              />
            ) : (
              <ScrollView
                style={styles.versesScroll}
                contentContainerStyle={styles.versesContent}
                showsVerticalScrollIndicator={false}
              >
                {verses.map((verse) => (
                  <Text key={verse.id} style={styles.verseText}>
                    {verse.text_uthmani}{' '}
                    <Text style={styles.verseNumber}>
                      ﴿{verse.verse_key.split(':')[1]}﴾
                    </Text>
                  </Text>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.closeVerses}
              onPress={toggleVerses}
            >
              <Ionicons name="chevron-down" size={24} color={Palette.mistGrey} />
            </TouchableOpacity>
          </LinearGradient>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.carbonBlack,
  },
  bgGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Palette.pureWhite,
    letterSpacing: 0.5,
  },
  shareBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  artworkContainer: {
    marginTop: 20,
    marginBottom: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(130, 155, 140, 0.15)',
  },
  artwork: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(130, 155, 140, 0.2)',
  },
  artworkImage: {
    width: 120,
    height: 120,
  },
  surahInfo: {
    alignItems: 'center',
    marginBottom: 36,
  },
  surahArabic: {
    fontSize: 34,
    fontWeight: '700',
    color: Palette.pureWhite,
    marginBottom: 4,
  },
  surahName: {
    fontSize: 18,
    color: Palette.mistGrey,
    fontWeight: '500',
    marginBottom: 6,
  },
  surahMeta: {
    fontSize: 12,
    color: Palette.slateGrey,
    marginBottom: 4,
  },
  reciterMeta: {
    fontSize: 14,
    color: Palette.calmSage,
    fontWeight: '600',
  },
  progressSection: {
    width: '100%',
    marginBottom: 32,
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    gap: 2.5,
    marginBottom: 8,
  },
  slider: {
    width: '100%',
    height: 40,
    marginBottom: -4,
  },
  waveBar: {
    width: 3.5,
    height: 40,
    borderRadius: 2,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeText: {
    fontSize: 12,
    color: Palette.mistGrey,
    fontVariant: ['tabular-nums'],
  },
  controlsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 10,
    marginBottom: 40,
  },
  controlSideBtn: {
    flex: 1,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  skipBtnContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnWrapper: {
    flex: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Palette.calmSage,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: Palette.calmSage,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
  },
  skipLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Palette.pureWhite,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  swipeHint: {
    alignItems: 'center',
    gap: 4,
  },
  swipeText: {
    fontSize: 13,
    color: Palette.mistGrey,
    opacity: 0.6,
  },
  // Verses overlay
  versesOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  versesGradient: {
    flex: 1,
    paddingTop: 50,
  },
  versesHeader: {
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(130, 155, 140, 0.15)',
  },
  versesHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Palette.slateGrey,
    marginBottom: 16,
  },
  versesTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Palette.pureWhite,
    marginBottom: 4,
  },
  versesSub: {
    fontSize: 13,
    color: Palette.mistGrey,
  },
  versesScroll: {
    flex: 1,
  },
  versesContent: {
    padding: 24,
    paddingBottom: 100,
  },
  verseText: {
    fontSize: 24,
    lineHeight: 48,
    color: Palette.pureWhite,
    textAlign: 'right',
    writingDirection: 'rtl',
    fontWeight: '400',
  },
  verseNumber: {
    fontSize: 16,
    color: Palette.calmSage,
    fontWeight: '600',
  },
  closeVerses: {
    position: 'absolute',
    top: 56,
    right: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
