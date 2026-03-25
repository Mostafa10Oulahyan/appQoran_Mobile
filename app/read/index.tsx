import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Dimensions,
  TextInput,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Palette } from '@/constants/theme';
import { getChapters, Chapter } from '@/services/quranApi';

// Dummy Juz data for structural layout matching reference image
const JUZ_DATA = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  startPage: i * 20 + 2, // Approximate
  hizbs: [
    { num: i * 2 + 1, quarters: ['ربع', 'نصف', '3 أرباع'] },
    { num: i * 2 + 2, quarters: ['ربع', 'نصف', '3 أرباع'] },
  ],
}));

export default function ReadIndexScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; fromPager?: string }>();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'surahs' | 'juzs'>((params.tab as 'surahs' | 'juzs') || 'surahs');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [searchQuery, setSearchQuery] = useState('');

  // For reference matching `Surah Index page.png`, page numbers for surahs
  // Quran.com API v4 chapters endpoint provides `pages: [start, end]`
  
  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (params.tab === 'juzs' || params.tab === 'surahs') {
      setActiveTab(params.tab);
    }
  }, [params.tab]);

  const loadData = async () => {
    try {
      const data = await getChapters();
      setChapters(data);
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

  const filteredChapters = chapters.filter(chapter => 
    chapter.name_arabic.includes(searchQuery) || 
    chapter.name_simple.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectSurah = (chapter: Chapter) => {
    const startPage = chapter.pages[0] || 1;
    router.replace({
      pathname: '/read/pager',
      params: { initialPage: startPage.toString(), surahName: chapter.name_arabic },
    });
  };

  const handleSelectJuz = (startPage: number) => {
    router.replace({
      pathname: '/read/pager',
      params: { initialPage: startPage.toString(), surahName: `الجزء ${Math.floor(startPage / 20) + 1}` },
    });
  };

  const renderSurah = ({ item, index }: { item: Chapter; index: number }) => {
    const isEven = index % 2 === 0;
    const startPage = item.pages && item.pages.length > 0 ? item.pages[0] : 1;

    return (
      <TouchableOpacity
        style={[
          styles.listRow,
          isEven && styles.listRowEven,
        ]}
        activeOpacity={0.7}
        onPress={() => handleSelectSurah(item)}
      >
        {/* Far Right: Surah Makkah/Madinah Icon placeholder & Number */}
        <View style={styles.surahRightIcon}>
          <View style={styles.surahNumberBadge}>
            <Text style={styles.surahNumberText}>{item.id}</Text>
          </View>
        </View>

        {/* Center Right: Arabic Name & Meta */}
        <View style={styles.surahInfoRight}>
          <Text style={styles.surahArabicName}>{item.name_arabic}</Text>
          <Text style={styles.surahMeta}>
            {item.revelation_place === 'makkah' ? 'مكية' : 'مدنية'} • آياتها {item.verses_count}
          </Text>
        </View>
        
        {/* Center Left: English Name */}
        <View style={styles.surahInfoLeft}>
          <Text style={styles.surahEnglishName}>{item.name_simple}</Text>
          <Text style={styles.surahEnglishTranslated}>{item.translated_name.name}</Text>
        </View>

        {/* Left Edge: Page Number */}
        <View style={styles.pageNumberContainer}>
          <Text style={styles.pageNumberText}>{startPage}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderJuz = ({ item, index }: { item: typeof JUZ_DATA[0]; index: number }) => {
    const isEven = index % 2 === 0;
    
    return (
      <View style={[
        styles.juzRow,
        isEven && styles.listRowEven,
      ]}>
        {/* Right Edge: Juz Number */}
        <TouchableOpacity
          style={styles.juzColMain}
          onPress={() => handleSelectJuz(item.startPage)}
        >
          <Text style={styles.juzMainText}>الجزء {item.id}</Text>
        </TouchableOpacity>

        {/* Center: Hizbs and Quarters */}
        <View style={styles.hizbContainer}>
          {item.hizbs.map((hizb, hIdx) => (
            <View
              key={hIdx}
              style={[
                styles.hizbRow,
                hIdx === 0 && { borderBottomWidth: 1, borderBottomColor: '#E0E0E0' }
              ]}
            >
              <TouchableOpacity
                style={styles.hizbLabelCell}
                onPress={() => handleSelectJuz(item.startPage + (hIdx * 10))}
              >
                <Text style={styles.juzText}>الحزب {hizb.num}</Text>
              </TouchableOpacity>
              
              <View style={styles.quartersRow}>
                <TouchableOpacity style={styles.quarterCell} onPress={() => handleSelectJuz(item.startPage + (hIdx * 10) + 2)}>
                  <Text style={styles.quarterText}>ربع</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quarterCell} onPress={() => handleSelectJuz(item.startPage + (hIdx * 10) + 5)}>
                  <Text style={styles.quarterText}>نصف</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.quarterCell, { borderLeftWidth: 0 }]} onPress={() => handleSelectJuz(item.startPage + (hIdx * 10) + 7)}>
                  <Text style={styles.quarterText}>3 أرباع</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        {/* Left Edge: Page Number */}
        <View style={styles.juzPageCol}>
          <Text style={styles.juzPageText}>{item.startPage}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {/* Header Area */}
      <LinearGradient
        colors={[Palette.calmSage, Palette.slateGrey]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerArea}
      >
        <View style={styles.headerContentContainer}>
          <TouchableOpacity 
            style={styles.backBtnWrapper} 
            onPress={() => {
              if (params.fromPager === 'true') {
                router.back();
              } else {
                router.push('/home');
              }
            }}
          >
            <Ionicons 
              name={params.fromPager === 'true' ? "close" : "chevron-back"} 
              size={28} 
              color={Palette.pureWhite} 
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {activeTab === 'surahs' ? 'فهرس السور' : 'فهرس الأجزاء'}
          </Text>
          <View style={{ width: 44 }} />
        </View>
      </LinearGradient>
      
      {/* Floating Header UI */}
      <View style={styles.floatingHeaderContainer}>
        {/* Tabs */}
        <View style={styles.tabsWrapper}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'juzs' && styles.tabActive]}
            onPress={() => setActiveTab('juzs')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, activeTab === 'juzs' && styles.tabTextActive]}>
              الجزء
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'surahs' && styles.tabActive]}
            onPress={() => setActiveTab('surahs')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, activeTab === 'surahs' && styles.tabTextActive]}>
              السورة
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        {activeTab === 'surahs' && (
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="بحث عن اسم سورة"
              placeholderTextColor={'#A0A0A0'}
              value={searchQuery}
              onChangeText={setSearchQuery}
              textAlign="right"
            />
            <Ionicons name="search" size={20} color={Palette.mistGrey} style={styles.searchIcon} />
          </View>
        )}
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Palette.calmSage} />
          <Text style={styles.loadingText}>جاري التحميل...</Text>
        </View>
      ) : (
        <Animated.View style={[styles.listContainer, { opacity: fadeAnim }]}>
          {activeTab === 'surahs' ? (
            <FlatList
              data={filteredChapters}
              renderItem={renderSurah}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <FlatList
              data={JUZ_DATA}
              renderItem={renderJuz}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA', // Light background matching mockup
  },
  containerDark: {
    // Unused - kept to avoid style reference errors
  },
  headerArea: {
    paddingTop: 40, // Reduced padding
    paddingBottom: 80, // Space for the floating elements
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    width: '100%',
  },
  backBtnWrapper: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    zIndex: 10,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: Palette.pureWhite,
    textAlign: 'center',
  },
  floatingHeaderContainer: {
    marginTop: -60,
    paddingHorizontal: 20,
    zIndex: 20,
  },
  tabsWrapper: {
    flexDirection: 'row',
    backgroundColor: Palette.pureWhite,
    borderRadius: 30,
    padding: 4,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    marginBottom: 20,
  },
  tabsWrapperDark: {
    // Unused
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 26,
  },
  tabActive: {
    backgroundColor: Palette.calmSage,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#606060',
  },
  tabTextDark: {
    // Unused
  },
  tabTextActive: {
    color: Palette.pureWhite,
    fontWeight: '700',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.pureWhite,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 50,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    marginBottom: 10,
  },
  searchContainerDark: {
    // Unused
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
    color: Palette.carbonBlack,
  },
  searchInputDark: {
    // Unused
  },
  searchIcon: {
    marginLeft: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: Palette.mistGrey,
    fontSize: 15,
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 100,
  },
  textDark: {
    // Unused
  },
  borderDark: {
    // Unused
  },
  
  // SURAH STYLES
  listRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: Palette.pureWhite,
    borderRadius: 12,
    marginBottom: 8,
    paddingHorizontal: 16,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  listRowDark: {
    // Unused
  },
  listRowEven: {
    backgroundColor: '#FAFCFC',
  },
  listRowEvenDark: {
    // Unused
  },
  surahRightIcon: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 16,
  },
  surahNumberBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(130, 155, 140, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '45deg' }],
  },
  surahNumberBadgeDark: {
    // Unused
  },
  surahNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.calmSage,
    transform: [{ rotate: '-45deg' }],
  },
  surahNumberTextDark: {
    // Unused
  },
  surahInfoRight: {
    flex: 1,
    alignItems: 'flex-start', // RTL flex-start is actually right side
  },
  surahArabicName: {
    fontSize: 20,
    fontWeight: '800',
    color: Palette.carbonBlack,
    marginBottom: 4,
  },
  surahMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.slateGrey,
  },
  surahInfoLeft: {
    flex: 1,
    alignItems: 'flex-start', // LTR
    marginLeft: 16,
  },
  surahEnglishName: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.carbonBlack,
    marginBottom: 2,
  },
  surahEnglishTranslated: {
    fontSize: 11,
    color: Palette.mistGrey,
  },
  pageNumberContainer: {
    width: 45,
    alignItems: 'center',
  },
  pageNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.calmSage,
    fontVariant: ['tabular-nums'],
  },

  // JUZ STYLES
  juzRow: {
    flexDirection: 'row-reverse',
    backgroundColor: Palette.pureWhite,
    borderRadius: 12,
    marginBottom: 8,
    overflow: 'hidden',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  juzRowDark: {
    // Unused
  },
  juzColMain: {
    width: 80,
    justifyContent: 'center',
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#F0F0F0',
    backgroundColor: 'rgba(130, 155, 140, 0.08)',
  },
  juzMainText: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.carbonBlack,
    textAlign: 'center',
  },
  hizbContainer: {
    flex: 1,
  },
  hizbRow: {
    flex: 1,
    flexDirection: 'row-reverse',
    minHeight: 40,
  },
  hizbLabelCell: {
    width: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#F0F0F0',
    backgroundColor: 'rgba(0,0,0, 0.02)',
  },
  hizbLabelCellDark: {
    // Unused
  },
  juzText: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.mistGrey,
  },
  quartersRow: {
    flex: 1,
    flexDirection: 'row-reverse',
  },
  quarterCell: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: '#F5F5F5',
  },
  quarterText: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.slateGrey,
  },
  juzPageCol: {
    width: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#F0F0F0',
    backgroundColor: 'rgba(130, 155, 140, 0.04)',
  },
  juzPageText: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.carbonBlack,
    fontVariant: ['tabular-nums'],
  },
});
