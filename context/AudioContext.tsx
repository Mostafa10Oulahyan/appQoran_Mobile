import React, { createContext, useContext, useState } from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';

interface AudioState {
  isPlaying: boolean;
  currentChapterId: string | null;
  currentChapterName: string | null;
  currentChapterArabic: string | null;
  currentReciterName: string | null;
  currentReciterArabic: string | null;
  currentReciterId: string | null;
  position: number;
  duration: number;
  didJustFinish: boolean;
  isAutoNext: boolean;
  isRepeat: boolean;
  currentChapterVersesCount: string | null;
}

interface AudioContextType {
  audioState: AudioState;
  setAudioState: React.Dispatch<React.SetStateAction<AudioState>>;
  sound: Audio.Sound | null;
  setSound: (sound: Audio.Sound | null) => void;
  playChapter: (chapter: { id: string; name: string; name_arabic: string; verses_count: string }, reciter: { id: string; name: string; name_arabic: string }) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekTo: (milliseconds: number) => Promise<void>;
  stopAudio: () => Promise<void>;
  setIsAutoNext: (val: boolean) => void;
  setIsRepeat: (val: boolean) => void;
  playNextChapter: () => Promise<void>;
  playPreviousChapter: () => Promise<void>;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [audioState, setAudioState] = useState<AudioState>({
    isPlaying: false,
    currentChapterId: null,
    currentChapterName: null,
    currentChapterArabic: null,
    currentReciterName: null,
    currentReciterArabic: null,
    currentReciterId: null,
    position: 0,
    duration: 0,
    didJustFinish: false,
    isAutoNext: false,
    isRepeat: false,
    currentChapterVersesCount: null,
  });

  const [sound, setInternalSound] = useState<Audio.Sound | null>(null);

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      setAudioState(prev => ({
        ...prev,
        isPlaying: status.isPlaying,
        position: status.positionMillis,
        duration: status.durationMillis || 0,
        didJustFinish: status.didJustFinish || false,
      }));
    }
  };

  const setSound = (newSound: Audio.Sound | null) => {
    if (sound) {
      sound.unloadAsync();
    }
    setInternalSound(newSound);
    // Reset transient state when track changes to prevent triple-triggers
    setAudioState(prev => ({ ...prev, didJustFinish: false }));
    if (newSound) {
      newSound.setOnPlaybackStatusUpdate(onPlaybackStatusUpdate);
    }
  };

  const togglePlayPause = async () => {
    if (!sound) return;
    if (audioState.isPlaying) {
      await sound.pauseAsync();
    } else {
      await sound.playAsync();
    }
  };

  const seekTo = async (milliseconds: number) => {
    if (!sound) return;
    await sound.setPositionAsync(milliseconds);
  };

  const setIsAutoNext = (val: boolean) => setAudioState(p => ({ ...p, isAutoNext: val }));
  const setIsRepeat = (val: boolean) => setAudioState(p => ({ ...p, isRepeat: val }));

  const playNextChapter = async () => {
    if (!audioState.currentReciterId || !audioState.currentChapterId) return;
    try {
      const { getAllChapterAudios, getChapters } = await import('@/services/quranApi');
      const [allAudioFiles, allChapters] = await Promise.all([
        getAllChapterAudios(parseInt(audioState.currentReciterId)),
        getChapters()
      ]);

      const currentIndex = allAudioFiles.findIndex((f: any) => f.chapter_id === parseInt(audioState.currentChapterId!));
      if (currentIndex !== -1 && currentIndex < allAudioFiles.length - 1) {
        const nextAudio = allAudioFiles[currentIndex + 1];
        const nextChapter = allChapters.find((c: any) => c.id === nextAudio.chapter_id);
        if (nextChapter) {
          // Fetch and load next audio
          const audioFile = await getAllChapterAudios(parseInt(audioState.currentReciterId!)).then(files => 
            files.find(f => f.chapter_id === nextChapter.id)
          );

          if (audioFile) {
            setAudioState(prev => ({
              ...prev,
              currentChapterId: nextChapter.id.toString(),
              currentChapterName: nextChapter.name_simple,
              currentChapterArabic: nextChapter.name_arabic,
              currentChapterVersesCount: nextChapter.verses_count.toString(),
            }));

            const { sound: newSound } = await Audio.Sound.createAsync(
              { uri: audioFile.audio_url },
              { shouldPlay: true }
            );
            setSound(newSound);
          }
        }
      }
    } catch (e) {
      console.error('Global playNextChapter failed:', e);
    }
  };

  const playPreviousChapter = async () => {
    if (!audioState.currentReciterId || !audioState.currentChapterId) return;
    try {
      const { getAllChapterAudios, getChapters } = await import('@/services/quranApi');
      const [allAudioFiles, allChapters] = await Promise.all([
        getAllChapterAudios(parseInt(audioState.currentReciterId)),
        getChapters()
      ]);

      const currentIndex = allAudioFiles.findIndex((f: any) => f.chapter_id === parseInt(audioState.currentChapterId!));
      if (currentIndex > 0) {
        const prevAudio = allAudioFiles[currentIndex - 1];
        const prevChapter = allChapters.find((c: any) => c.id === prevAudio.chapter_id);
        if (prevChapter) {
          const audioFile = await getAllChapterAudios(parseInt(audioState.currentReciterId!)).then(files => 
            files.find(f => f.chapter_id === prevChapter.id)
          );

          if (audioFile) {
            setAudioState(prev => ({
              ...prev,
              currentChapterId: prevChapter.id.toString(),
              currentChapterName: prevChapter.name_simple,
              currentChapterArabic: prevChapter.name_arabic,
              currentChapterVersesCount: prevChapter.verses_count.toString(),
            }));

            const { sound: newSound } = await Audio.Sound.createAsync(
              { uri: audioFile.audio_url },
              { shouldPlay: true }
            );
            setSound(newSound);
          }
        }
      }
    } catch (e) {
      console.error('Global playPreviousChapter failed:', e);
    }
  };

  // Global completion listener
  React.useEffect(() => {
    if (audioState.didJustFinish) {
      if (audioState.isRepeat && sound) {
        sound.replayAsync();
      } else if (audioState.isAutoNext) {
        playNextChapter();
      }
    }
  }, [audioState.didJustFinish]);

  const stopAudio = async () => {
    try {
      if (sound) {
        await sound.stopAsync();
        await sound.unloadAsync();
        setInternalSound(null);
      }
    } catch (e) {
      console.error('Error stopping audio:', e);
    } finally {
      setAudioState(prev => ({
        ...prev,
        isPlaying: false,
        currentChapterId: null,
        currentChapterName: null,
        currentChapterArabic: null,
        currentReciterName: null,
        currentReciterArabic: null,
        currentReciterId: null,
        position: 0,
        duration: 0,
        didJustFinish: false,
      }));
    }
  };

  const playChapter = async (chapter: any, reciter: any) => {
    // This will be implemented more fully if we move the loading logic here
    // For now, it acts as a placeholder or can be used to sync from the player
  };

  return (
    <AudioContext.Provider value={{ 
      audioState, 
      setAudioState, 
      sound, 
      setSound, 
      playChapter, 
      togglePlayPause, 
      seekTo, 
      stopAudio,
      setIsAutoNext,
      setIsRepeat,
      playNextChapter,
      playPreviousChapter
    }}>
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (context === undefined) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};
