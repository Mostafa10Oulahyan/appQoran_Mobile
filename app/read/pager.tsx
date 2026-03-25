import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Animated,
  StatusBar as RNStatusBar,
  Modal,
  TextInput,
  FlatList,
  useWindowDimensions,
  Platform,
  GestureResponderEvent,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Palette } from '@/constants/theme';
import { SURAH_NAMES_AR } from '@/constants/surahNames';
import { getChapters, Chapter, searchQuran, SearchResult, getVersePage, normalizeArabicText } from '@/services/quranApi';
import { useBookmarks } from '@/hooks/useBookmarks';
import * as BookmarkService from '@/services/bookmarkService';

const TOTAL_PAGES = 604;

// High quality Madani Mushaf images
const getPageUrl = (page: number) => {
  const paddedPage = page.toString().padStart(3, '0');
  return `https://www.mp3quran.net/api/quran_pages_arabic/${paddedPage}.png`;
};

export default function PagerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ initialPage?: string; surahName?: string }>();
  const { width, height } = useWindowDimensions();
  const initialPageNum = params.initialPage ? parseInt(params.initialPage) : 1;
  const [currentPage, setCurrentPage] = useState(initialPageNum);
  const [isMenuVisible, setIsMenuVisible] = useState(false);
  const [isPopupVisible, setIsPopupVisible] = useState(false);
  const [isDuaaVisible, setIsDuaaVisible] = useState(false);
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  
  // Search Ayah states
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [popupInput, setPopupInput] = useState('');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  
  const { 
    addBookmark, 
    isPageBookmarked, 
    getBookmarkByPage, 
    removeBookmarkByPage 
  } = useBookmarks();
  const { bottom: bottomInset } = useSafeAreaInsets();

  const pagerRef = useRef<FlatList>(null);

  // iOS Swipe vs Click fix: track touch to distinguish swipe from tap
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isSwiping = useRef(false);
  
  // Animations for menus
  const menuAnim = useRef(new Animated.Value(0)).current;

  // Array of page numbers from 604 down to 1
  // This allows Arabic right-to-left reading organically (page 1 is at index 603, scrolled all the way right)
  const pagesData = Array.from({ length: TOTAL_PAGES }, (_, i) => TOTAL_PAGES - i);

  const pageToIndex = (p: number) => TOTAL_PAGES - p;

  useEffect(() => {
    // Load chapters and then last read page
    getChapters().then(async (data) => {
      setChapters(data);
      
      const lastPage = await BookmarkService.getLastRead();
      // Prioritize the explicite initialPage parameter if it exists
      const targetPage = params.initialPage ? initialPageNum : (lastPage || 1);
      
      // Delay slightly to ensure FlatList is ready
      setTimeout(() => {
        goToPage(targetPage);
      }, 200);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    // Hide status bar when menus are hidden for immersive reading
    RNStatusBar.setHidden(!isMenuVisible, 'fade');
  }, [isMenuVisible]);

  const toggleMenus = () => {
    const toValue = isMenuVisible ? 0 : 1;
    setIsMenuVisible(!isMenuVisible);
    
    Animated.timing(menuAnim, {
      toValue,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: any[] }) => {
    if (viewableItems.length > 0) {
      const p = viewableItems[0].item;
      setCurrentPage(p);
      // Automatically save last read page
      BookmarkService.setLastRead(p);
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50
  }).current;

  const goToPage = (p: number) => {
    if (p >= 1 && p <= TOTAL_PAGES && pagerRef.current) {
      try {
        pagerRef.current.scrollToIndex({ index: pageToIndex(p), animated: false });
      } catch (e) {
        // FlatList might not be ready, try once more with a micro-task delay
        setTimeout(() => {
          pagerRef.current?.scrollToIndex({ index: pageToIndex(p), animated: false });
        }, 50);
      }
      setCurrentPage(p);
    }
  };

  const submitPopup = () => {
    const p = parseInt(popupInput);
    if (!isNaN(p)) {
      goToPage(p);
    }
    setIsPopupVisible(false);
    setPopupInput('');
    setIsMenuVisible(false);
    menuAnim.setValue(0);
  };

  const jumpToSurah = (chapter: Chapter) => {
    const startPage = chapter.pages[0] || 1;
    goToPage(startPage);
    
    // Update the URL to reflect the new Surah name
    router.setParams({ surahName: chapter.name_arabic });
    
    setIsPopupVisible(false);
    setPopupInput('');
    setIsMenuVisible(false);
    menuAnim.setValue(0);
  };

  // Swipe detection handlers for iOS ghost click prevention
  const handleTouchStart = (e: GestureResponderEvent) => {
    const touch = e.nativeEvent;
    touchStartX.current = touch.pageX;
    touchStartY.current = touch.pageY;
    isSwiping.current = false;
  };

  const handleTouchMove = (e: GestureResponderEvent) => {
    const touch = e.nativeEvent;
    const deltaX = Math.abs(touch.pageX - touchStartX.current);
    const deltaY = Math.abs(touch.pageY - touchStartY.current);
    // If horizontal movement exceeds threshold, it's a swipe
    if (deltaX > 10 || deltaY > 10) {
      isSwiping.current = true;
    }
  };

  const handleTouchEnd = () => {
    // isSwiping ref is checked by handlePagerPress
  };

  const handlePagerPress = () => {
    if (isSwiping.current) {
      // It was a swipe, not a tap — ignore
      isSwiping.current = false;
      return;
    }
    toggleMenus();
  };

  const isNumericInput = popupInput.trim().length > 0 && !isNaN(Number(popupInput));
  
  const filteredChapters = chapters.filter(c => {
    const search = normalizeArabicText(popupInput);
    if (!search) return true;
    return (
      normalizeArabicText(c.name_arabic).includes(search) || 
      c.name_simple.toLowerCase().includes(search.toLowerCase())
    );
  });

  const handleSearchAyah = async () => {
    const keyword = searchKeyword.trim();
    if (keyword.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    const results = await searchQuran(keyword);
    setSearchResults(results);
    setIsSearching(false);
  };

  // Debounced search for Ayah
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isSearchVisible) {
        handleSearchAyah();
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchKeyword, isSearchVisible]);

  const jumpToSearchResult = async (result: SearchResult) => {
    // verse_key is formatted like "2:255" (Surah:Verse)
    const page = await getVersePage(result.verse_key);
    
    if (page) {
      goToPage(page);
      
      // Also update surah name in header based on the verse_key
      const surahNumber = parseInt(result.verse_key.split(':')[0]);
      const chapter = chapters.find(c => c.id === surahNumber);
      if (chapter) {
        router.setParams({ surahName: chapter.name_arabic });
      }
      
      setIsSearchVisible(false);
    } else {
      // Fallback to start of surah if page fetch fails
      const surahNumber = parseInt(result.verse_key.split(':')[0]);
      const chapter = chapters.find(c => c.id === surahNumber);
      if (chapter) {
        jumpToSurah(chapter);
        setIsSearchVisible(false);
      }
    }
  };

  // Header and Footer animated styles
  const overlayOpacity = menuAnim; // 0 = hidden, 1 = visible
  const headerTranslateY = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-60, 0],
  });
  const footerTranslateY = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [80, 0],
  });

  // Calculate approximate Juz/Hizb info
  const currentJuz = Math.min(30, Math.floor((currentPage - 2) / 20) + 1);
  const currentHizb = Math.min(60, Math.floor((currentPage - 2) / 10) + 1);

  // Calculate current Surah based on page
  // A page can have multiple surahs, we'll just take the first one that starts on or before this page
  // and hasn't ended (if we had end pages). Quran API v4 usually gives an array of pages.
  let activeSurahName = params.surahName || 'سورة';
  if (chapters.length > 0) {
    const currentChapter = [...chapters].reverse().find(c => {
      if (!c.pages || c.pages.length === 0) return false;
      return c.pages[0] <= currentPage;
    });
    if (currentChapter) {
      activeSurahName = currentChapter.name_arabic;
    }
  }

  // Formatting page numbers for jumping overlay (001 format)
  const formattedPage = currentPage.toString().padStart(3, '0');

  return (
    <View style={[styles.container, styles.lightModeContainer]}>
      <StatusBar style={isMenuVisible ? 'light' : 'dark'} hidden={!isMenuVisible} />

      {/* Pager */}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={handlePagerPress}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <FlatList
          ref={pagerRef}
          data={pagesData}
          keyExtractor={(item) => item.toString()}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          scrollEnabled={!isMenuVisible}
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          initialScrollIndex={pageToIndex(initialPageNum)}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          renderItem={({ item: pageNum }) => (
            <View style={[styles.pageContainer, { width, height }]}>
              <View style={styles.pageInner}>
                <Image
                  source={{ uri: getPageUrl(pageNum) }}
                  style={styles.pageImage}
                  contentFit="fill"
                  cachePolicy="memory-disk"
                  priority="high"
                  transition={200}
                  onError={(e) => console.log(`Error loading page ${pageNum}:`, e)}
                />
                {isPageBookmarked(pageNum) && (
                  <View style={styles.bookmarkIndicatorBox}>
                    <Image 
                      source={require('../../assets/images/Bookmarked_page.png')}
                      style={[styles.bookmarkImage, { tintColor: '#E53935' }]}
                      contentFit="contain"
                    />
                  </View>
                )}
              </View>
            </View>
          )}
        />
      </Pressable>

      {/* Overlay Menus */}
      <View style={styles.menusWrapper} pointerEvents="box-none">
        {/* Top Header Menu */}
        <Animated.View
          pointerEvents={isMenuVisible ? 'box-none' : 'none'}
          style={[styles.headerOverlay, { opacity: overlayOpacity, transform: [{ translateY: headerTranslateY }] }]}
        >
          <LinearGradient
            colors={['rgba(20, 25, 27, 0.95)', 'rgba(35, 45, 48, 0.85)', 'rgba(20, 25, 27, 0)']}
            locations={[0, 0.6, 1]}
            style={styles.headerGradient}
          >
            <View style={styles.headerTop}>
              <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
                <Ionicons name="close" size={28} color={Palette.pureWhite} />
              </TouchableOpacity>
              
              <View style={styles.headerCenter}>
                <Text style={styles.headerSurah}>{activeSurahName}</Text>
                <Text style={styles.headerInfo}>الجزء {currentJuz} - الحزب {currentHizb}</Text>
              </View>

              <TouchableOpacity 
                style={styles.iconBtn}
                onPress={async () => {
                  if (isPageBookmarked(currentPage)) {
                    await removeBookmarkByPage(currentPage);
                    Alert.alert('تم حذف العلامة');
                  } else {
                    const currentChapter = [...chapters].reverse().find(c => c.pages[0] <= currentPage);
                    const surahId = currentChapter ? currentChapter.id : 1;
                    const surahNameAr = currentChapter ? currentChapter.name_arabic : 'سورة';
                    
                    await addBookmark({
                      surah_id: surahId,
                      ayah_number: 1,
                      page_number: currentPage,
                      surah_name_ar: surahNameAr,
                      timestamp: Date.now()
                    });
                    Alert.alert('نجاح', 'تم حفظ علامة للصفحة ' + currentPage);
                  }
                }}
              >
                <Ionicons 
                  name={isPageBookmarked(currentPage) ? "bookmark" : "bookmark-outline"} 
                  size={24} 
                  color={isPageBookmarked(currentPage) ? "#E53935" : Palette.pureWhite} 
                />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Bottom Footer Menu */}
        <Animated.View
          pointerEvents={isMenuVisible ? 'box-none' : 'none'}
          style={[styles.footerOverlay, { opacity: overlayOpacity, transform: [{ translateY: footerTranslateY }] }]}
        >
          <View style={[styles.footerGridContainer, { paddingBottom: Math.max(bottomInset, 16) }]}>
            {/* Row 1 */}
            <View style={styles.footerGridRow}>
              <TouchableOpacity 
                style={[styles.footerGridItem, { flex: 1, justifyContent: 'center' }]} 
                onPress={() => setIsSearchVisible(true)}
              >
                <Text style={styles.footerGridText}>إبحث عن آية</Text>
                <Ionicons name="search" size={20} color={Palette.mistGrey} style={{ marginLeft: 8 }} />
              </TouchableOpacity>
            </View>

            {/* Row 2 */}
            <View style={styles.footerGridRow}>
              <TouchableOpacity 
                style={[styles.footerGridItem, { flex: 0.45 }]} 
                onPress={async () => {
                  const savedBookmarks = await BookmarkService.getBookmarks();
                  if (savedBookmarks.length > 0) {
                    // Go to the most recent bookmark
                    const latest = savedBookmarks[0];
                    if (latest.page_number) {
                      goToPage(latest.page_number);
                      setIsMenuVisible(false);
                      menuAnim.setValue(0);
                    }
                  } else {
                    Alert.alert('تنبيه', 'لا توجد علامة محفوظة');
                  }
                }}
              >
                <Text style={styles.footerGridText}>الإنتقال إلى العلامة</Text>
                <Ionicons name="bookmark" size={20} color={Palette.mistGrey} style={{ marginLeft: 8 }} />
              </TouchableOpacity>
              <View style={styles.gridDivider} />
              <TouchableOpacity 
                style={[styles.footerGridItem, { flex: 0.55 }]} 
                onPress={() => setIsPopupVisible(true)}
              >
                <Text style={styles.footerGridText}>تغيير الصفحة</Text>
                <Ionicons name="document-text-outline" size={20} color={Palette.mistGrey} style={{ marginLeft: 8 }} />
              </TouchableOpacity>
            </View>

            {/* Row 3 */}
            <View style={[styles.footerGridRow, { borderBottomWidth: 0 }]}>
              <TouchableOpacity 
                style={[styles.footerGridItem, { flex: 0.33 }]} 
                onPress={() => router.replace({ pathname: '/read', params: { tab: 'surahs', fromPager: 'true' } })}
              >
                <Text style={styles.footerGridText}>الفهرس</Text>
                <Ionicons name="list" size={20} color={Palette.mistGrey} style={{ marginLeft: 8 }} />
              </TouchableOpacity>
              <View style={styles.gridDivider} />
              <TouchableOpacity 
                style={[styles.footerGridItem, { flex: 0.33 }]} 
                onPress={() => router.replace({ pathname: '/read', params: { tab: 'juzs', fromPager: 'true' } })}
              >
                <Text style={styles.footerGridText}>الأجزاء</Text>
                <Ionicons name="pie-chart-outline" size={20} color={Palette.mistGrey} style={{ marginLeft: 8 }} />
              </TouchableOpacity>
              <View style={styles.gridDivider} />
              <TouchableOpacity 
                style={[styles.footerGridItem, { flex: 0.34 }]} 
                onPress={() => setIsDuaaVisible(true)}
              >
                <Text style={styles.footerGridText}>دعاء الختم</Text>
                <Ionicons name="book-outline" size={20} color={Palette.mistGrey} style={{ marginLeft: 8 }} />
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>

        {/* Floating navigation arrow on the left side to help with iOS swipe issues */}
        {Platform.OS === 'ios' && !isMenuVisible && (
          <TouchableOpacity
            style={styles.leftNavArrow}
            activeOpacity={0.6}
            onPress={() => {
              if (currentPage < TOTAL_PAGES) {
                goToPage(currentPage + 1);
              }
            }}
          >
            <Ionicons name="chevron-back" size={28} color="rgba(0,0,0,0.3)" />
          </TouchableOpacity>
        )}
      </View>

      {/* Change Page Popup Dialog */}
      <Modal
        visible={isPopupVisible}
        transparent
        animationType="fade"
      >
        <View style={styles.popupOverlay}>
          <View style={styles.popupBox}>
            <View style={styles.popupHeader}>
              <Text style={styles.popupTitle}>إنتقال / بحث</Text>
              <TouchableOpacity onPress={() => setIsPopupVisible(false)} style={styles.popupCloseBtn}>
                <Ionicons name="close" size={24} color={Palette.carbonBlack} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.popupInfoBox}>
               <Text style={styles.popupInfoText}>إنتقال للصفحة أو السورة:</Text>
               <Text style={styles.popupSubText}>أدخل رقم صفحة أو اسم سورة</Text>
            </View>

            <TextInput
              style={styles.popupInput}
              keyboardType="default"
              value={popupInput}
              onChangeText={setPopupInput}
              placeholder="مثال: البقرة أو 5"
              placeholderTextColor={Palette.mistGrey}
              autoFocus
              selectionColor={Palette.calmSage}
            />

            <View style={styles.popupSurahListContainer}>
              <FlatList
                data={filteredChapters}
                keyExtractor={(item) => item.id.toString()}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    style={styles.popupSurahItem}
                    onPress={() => jumpToSurah(item)}
                  >
                    <Text style={styles.popupSurahName}>{item.name_arabic}</Text>
                    <Text style={styles.popupSurahPage}>صفحة {item.pages[0]}</Text>
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  <Text style={styles.popupEmptyText}>لا توجد نتائج</Text>
                }
              />
            </View>

            {isNumericInput && (
              <View style={styles.popupActions}>
                <TouchableOpacity 
                  style={[styles.popupBtn, { backgroundColor: Palette.calmSage, flex: 1 }]}
                  onPress={submitPopup}
                >
                  <Text style={styles.popupBtnText}>إنتقال لصفحة {popupInput}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Search Ayah Modal */}
      <Modal
        visible={isSearchVisible}
        transparent
        animationType="fade"
      >
        <View style={styles.popupOverlay}>
          <View style={styles.popupBox}>
            <View style={styles.popupHeader}>
              <Text style={styles.popupTitle}>إبحث عن آية</Text>
              <TouchableOpacity onPress={() => setIsSearchVisible(false)} style={styles.popupCloseBtn}>
                <Ionicons name="close" size={24} color={Palette.carbonBlack} />
              </TouchableOpacity>
            </View>
            
            <View style={{ flexDirection: 'row', marginBottom: 20 }}>
              <TouchableOpacity 
                style={[styles.popupBtn, { backgroundColor: Palette.calmSage, paddingHorizontal: 20, borderRadius: 12 }]}
                onPress={handleSearchAyah}
              >
                <Ionicons name="search" size={24} color={Palette.pureWhite} />
              </TouchableOpacity>
              <TextInput
                style={[styles.popupInput, { flex: 1, marginBottom: 0, marginRight: 10, fontSize: 18 }]}
                keyboardType="default"
                value={searchKeyword}
                onChangeText={setSearchKeyword}
                onSubmitEditing={handleSearchAyah}
                placeholder="أدخل الكلمات للبحث..."
                placeholderTextColor={Palette.mistGrey}
                autoFocus
                selectionColor={Palette.calmSage}
              />
            </View>

            <View style={[styles.popupSurahListContainer, { maxHeight: 350 }]}>
              {isSearching ? (
                <Text style={styles.popupEmptyText}>جاري البحث...</Text>
              ) : (
                <FlatList
                  data={searchResults}
                  keyExtractor={(item, index) => item.verse_key + index}
                  keyboardShouldPersistTaps="handled"
                  renderItem={({ item }) => (
                    <TouchableOpacity 
                      style={[styles.popupSurahItem, { flexDirection: 'column', alignItems: 'flex-end', paddingVertical: 14 }]}
                      onPress={() => jumpToSearchResult(item)}
                    >
                      <Text style={[styles.popupSurahName, { textAlign: 'right', fontSize: 18, lineHeight: 30 }]} numberOfLines={3}>
                        {item.text.replace(/<[^>]*>?/gm, '')}
                      </Text>
                      <Text style={[styles.popupSurahPage, { marginTop: 8, color: Palette.calmSage, fontWeight: '700' }]}>
                        سورة {SURAH_NAMES_AR[parseInt(item.verse_key.split(':')[0])] || ''} - الآية {item.verse_key.split(':')[1]}
                      </Text>
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                    <Text style={styles.popupEmptyText}>لا توجد نتائج مطابقة</Text>
                  }
                />
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Duaa Khatm Al-Quran Modal */}
      <Modal
        visible={isDuaaVisible}
        transparent
        animationType="slide"
      >
        <View style={styles.popupOverlay}>
          <View style={styles.duaaBox}>
            <View style={styles.popupHeader}>
              <Text style={styles.popupTitle}>دعاء ختم القرآن الكريم</Text>
              <TouchableOpacity onPress={() => setIsDuaaVisible(false)} style={styles.popupCloseBtn}>
                <Ionicons name="close" size={24} color={Palette.carbonBlack} />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={[{ key: 'duaa' }]}
              showsVerticalScrollIndicator={false}
              renderItem={() => (
                <Text style={styles.duaaText}>
                  صَدَقَ اللهُ الْعَظِيمُ وَبَلَّغَ رَسُولُهُ الْكَرِيمُ، وَنَحْنُ عَلَى ذَلِكَ مِنَ الشَّاهِدِينَ، رَبَّنَا آمَنَّا بِمَا أَنْزَلْتَ وَاتَّبَعْنَا الرَّسُولَ فَاكْتُبْنَا مَعَ الشَّاهِدِينَ.
                  {'\n\n'}
                  اللَّهُمَّ ارْحَمْنِي بِالْقُرْآنِ، وَاجْعَلْهُ لِي إِمَاماً وَنُوراً وَهُدًى وَرَحْمَةً، اللَّهُمَّ ذَكِّرْنِي مِنْهُ مَا نُسِّيتُ، وَعَلِّمْنِي مِنْهُ مَا جَهِلْتُ، وَارْزُقْنِي تِلَاوَتَهُ آنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ، وَاجْعَلْهُ لِي حُجَّةً يَا رَبَّ الْعَالَمِينَ.
                  {'\n\n'}
                  اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الْحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ، وَاجْعَلِ الْمَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ.
                  {'\n\n'}
                  اللَّهُمَّ اجْعَلْ خَيْرَ عُمْرِي آخِرَهُ، وَخَيْرَ عَمَلِي خَوَاتِمَهُ، وَخَيْرَ أَيَّامِي يَوْمَ أَلْقَاكَ فِيهِ.
                  {'\n\n'}
                  اللَّهُمَّ إِنِّي أَسْأَلُكَ عِيشَةً هَنِيَّةً، وَمِيتَةً سَوِيَّةً، وَمَرَدًّا غَيْرَ مُخْزٍ وَلَا فَاضِحٍ.
                  {'\n\n'}
                  اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ الْمَسْأَلَةِ، وَخَيْرَ الدُّعَاءِ، وَخَيْرَ النَّجَاحِ، وَخَيْرَ الْعِلْمِ، وَخَيْرَ الْعَمَلِ، وَخَيْرَ الثَّوَابِ، وَخَيْرَ الْحَيَاةِ، وَخَيْرَ الْمَمَاتِ، وَثَبِّتْنِي وَثَقِّلْ مَوَازِينِي، وَحَقِّقْ إِيمَانِي، وَارْفَعْ دَرَجَتِي، وَتَقَبَّلْ صَلَاتِي، وَاغْفِرْ خَطِيئَاتِي، وَأَسْأَلُكَ الْعُلَا مِنَ الْجَنَّةِ.
                </Text>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  lightModeContainer: {
    backgroundColor: '#F4F0E6',
  },
  pageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageInner: {
    width: '100%',
    height: '100%',
  },
  pageImage: {
    width: '100%',
    height: '100%',
  },

  bookmarkIndicatorBox: {
    position: 'absolute',
    top: 5,
    right: 40, // Positioned near the top right of the page frame
    zIndex: 10,
    elevation: 10,
  },
  bookmarkImage: {
    width: 45,
    height: 120, // Long ribbon style
    opacity: 0.95,
  },
  
  // Menus
  menusWrapper: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  headerGradient: {
    paddingTop: 50,
    paddingBottom: 30, // more padding to fade out
    paddingHorizontal: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerSurah: {
    fontSize: 24, // slightly larger
    fontWeight: '800',
    color: Palette.pureWhite,
  },
  headerInfo: {
    fontSize: 13,
    color: Palette.pureWhite,
    opacity: 0.8,
    marginTop: 4,
  },
  
  footerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  footerGridContainer: {
    backgroundColor: 'rgba(28, 28, 28, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  footerGridRow: {
    flexDirection: 'row-reverse',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    height: 56,
  },
  footerGridItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  gridDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    height: '100%',
  },
  footerGridText: {
    color: '#DCDCDC',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  
  // Popup Dialog
  popupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  popupBox: {
    width: '85%',
    maxWidth: 400,
    backgroundColor: Palette.pureWhite,
    borderRadius: 16,
    padding: 24,
    alignSelf: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },

  popupHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  popupTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Palette.carbonBlack,
    textAlign: 'right',
  },

  popupCloseBtn: {
    padding: 4,
  },
  popupInfoBox: {
    alignItems: 'flex-end',
    marginBottom: 24,
  },
  popupInfoText: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.carbonBlack,
    marginBottom: 6,
  },

  popupSubText: {
    fontSize: 14,
    color: Palette.slateGrey,
  },
  popupInput: {
    borderWidth: 1,
    borderColor: Palette.mistGrey,
    borderRadius: 12,
    padding: 16,
    fontSize: 28,
    textAlign: 'center',
    color: Palette.carbonBlack,
    fontWeight: '700',
    marginBottom: 24,
    backgroundColor: Palette.pureWhite,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },

  popupActions: {
    flexDirection: 'row',
  },
  popupBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: Palette.calmSage,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  popupBtnText: {
    color: Palette.pureWhite,
    fontSize: 18,
    fontWeight: '700',
  },
  popupSurahListContainer: {
    maxHeight: 200,
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
  },
  popupSurahItem: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },

  popupSurahName: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.carbonBlack,
  },

  popupSurahPage: {
    fontSize: 14,
    color: Palette.slateGrey,
  },
  popupEmptyText: {
    textAlign: 'center',
    color: Palette.mistGrey,
    paddingVertical: 20,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  duaaBox: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: Palette.pureWhite,
    borderRadius: 20,
    padding: 24,
    alignSelf: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  duaaText: {
    fontSize: 22,
    lineHeight: 38,
    fontWeight: '600',
    color: Palette.carbonBlack,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  leftNavArrow: {
    position: 'absolute',
    left: 15,
    top: '48%',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
});
