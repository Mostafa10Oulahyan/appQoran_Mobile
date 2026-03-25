import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Palette } from '@/constants/theme';
import { getChapters, Chapter } from '@/services/quranApi';

export default function ListenSurahsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    reciterId: string;
    reciterName: string;
    reciterArabic: string;
    reciterStyle: string;
  }>();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [filtered, setFiltered] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadChapters();
  }, []);

  useEffect(() => {
    if (search.trim() === '') {
      setFiltered(chapters);
    } else {
      const q = search.toLowerCase();
      setFiltered(
        chapters.filter(
          (c) =>
            c.name_simple.toLowerCase().includes(q) ||
            c.name_arabic.includes(search) ||
            c.translated_name.name.toLowerCase().includes(q) ||
            c.id.toString() === q
        )
      );
    }
  }, [search, chapters]);

  const loadChapters = async () => {
    try {
      const data = await getChapters();
      setChapters(data);
      setFiltered(data);
    } catch (e) {
      console.error('Failed to load chapters:', e);
    } finally {
      setLoading(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleSelect = (chapter: Chapter) => {
    router.push({
      pathname: '/listen/player',
      params: {
        reciterId: params.reciterId,
        reciterName: params.reciterName,
        reciterArabic: params.reciterArabic,
        chapterId: chapter.id.toString(),
        chapterName: chapter.name_simple,
        chapterArabic: chapter.name_arabic,
        versesCount: chapter.verses_count.toString(),
      },
    });
  };

  const renderChapter = ({ item }: { item: Chapter }) => (
    <TouchableOpacity
      style={styles.chapterCard}
      activeOpacity={0.7}
      onPress={() => handleSelect(item)}
    >
      <View style={styles.chapterNumber}>
        <Text style={styles.chapterNumberText}>{item.id}</Text>
      </View>
      <View style={styles.chapterInfo}>
        <Text style={styles.chapterNameAr}>{item.name_arabic}</Text>
        <Text style={styles.chapterNameEn}>{item.name_simple}</Text>
        <View style={styles.chapterMeta}>
          <Text style={styles.metaText}>
            {item.revelation_place === 'makkah' ? '🕋 Makkah' : '🕌 Madinah'}
          </Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaText}>{item.verses_count} verses</Text>
        </View>
      </View>
      <Ionicons name="play-circle" size={32} color={Palette.calmSage} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[Palette.calmSage, Palette.slateGrey]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Palette.pureWhite} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>اختر السورة</Text>
          <View style={styles.headerSubtitleContainer}>
            <Text style={styles.headerSubtitleAr}>{params.reciterArabic}</Text>
            <Text style={styles.headerSubtitleEn}>{params.reciterName}</Text>
          </View>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="musical-notes" size={28} color="rgba(255,255,255,0.3)" />
        </View>
      </LinearGradient>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Palette.mistGrey} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search surah..."
            placeholderTextColor={Palette.slateGrey}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={Palette.mistGrey} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Palette.calmSage} />
          <Text style={styles.loadingText}>Loading surahs...</Text>
        </View>
      ) : (
        <Animated.View style={[styles.listContainer, { opacity: fadeAnim }]}>
          <FlatList
            data={filtered}
            renderItem={renderChapter}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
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
  header: {
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Palette.pureWhite,
  },
  headerSubtitleContainer: {
    alignItems: 'center',
    gap: 2,
  },
  headerSubtitleAr: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.pureWhite,
  },
  headerSubtitleEn: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
  headerIcon: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(130, 155, 140, 0.1)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(130, 155, 140, 0.15)',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: Palette.pureWhite,
    fontSize: 15,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: Palette.mistGrey,
    fontSize: 14,
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 8,
  },
  chapterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: 'rgba(71, 88, 92, 0.15)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(130, 155, 140, 0.08)',
  },
  chapterNumber: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(130, 155, 140, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  chapterNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.calmSage,
  },
  chapterInfo: {
    flex: 1,
  },
  chapterNameAr: {
    fontSize: 18,
    fontWeight: '600',
    color: Palette.pureWhite,
    textAlign: 'right',
    marginBottom: 1,
  },
  chapterNameEn: {
    fontSize: 13,
    color: Palette.mistGrey,
    marginBottom: 3,
  },
  chapterMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 11,
    color: Palette.slateGrey,
  },
  metaDot: {
    fontSize: 11,
    color: Palette.slateGrey,
  },
});
