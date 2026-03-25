import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Palette } from '@/constants/theme';
import { getRecitations, Recitation } from '@/services/quranApi';

const RECITER_TRANSLATIONS: Record<string, string> = {
  "AbdulBaset AbdulSamad": "عبد الباسط عبد الصمد",
  "Abdur-Rahman as-Sudais": "عبد الرحمن السديس",
  "Abu Bakr al-Shatri": "أبو بكر الشاطري",
  "Hani ar-Rifai": "هاني الرفاعي",
  "Mahmoud Khalil Al-Husary": "محمود خليل الحصري",
  "Mishari Rashid al-`Afasy": "مشاري راشد العفاسي",
  "Mohamed Siddiq al-Minshawi": "محمد صديق المنشاوي",
  "Sa`ud ash-Shuraym": "سعود الشريم",
  "Mohamed al-Tablawi": "محمد الطبلاوي",
};

const STYLE_TRANSLATIONS: Record<string, string> = {
  "Murattal": "مرتل",
  "Mujawwad": "مجود",
  "Muallim": "معلم",
};

export default function RecitersScreen() {
  const router = useRouter();
  const [reciters, setReciters] = useState<Recitation[]>([]);
  const [loading, setLoading] = useState(true);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadReciters();
  }, []);

  const loadReciters = async () => {
    try {
      const data = await getRecitations();
      setReciters(data);
    } catch (e) {
      console.error('Failed to load reciters:', e);
    } finally {
      setLoading(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleSelect = (reciter: Recitation) => {
    const arabicName = RECITER_TRANSLATIONS[reciter.reciter_name] || reciter.reciter_name;
    router.push({
      pathname: '/listen/surahs',
      params: {
        reciterId: reciter.id.toString(),
        reciterName: reciter.reciter_name,
        reciterArabic: arabicName,
        reciterStyle: reciter.style || '',
      },
    });
  };

  const renderReciter = ({ item, index }: { item: Recitation; index: number }) => {
    const arabicName = RECITER_TRANSLATIONS[item.reciter_name];
    const arabicStyle = item.style ? STYLE_TRANSLATIONS[item.style] : null;

    return (
      <TouchableOpacity
        style={styles.reciterCard}
        activeOpacity={0.7}
        onPress={() => handleSelect(item)}
      >
        <LinearGradient
          colors={[
            index % 2 === 0 ? 'rgba(130, 155, 140, 0.15)' : 'rgba(71, 88, 92, 0.2)',
            'rgba(27, 34, 37, 0.4)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.reciterGradient}
        >
          <View style={styles.reciterIcon}>
            <Ionicons name="mic" size={24} color={Palette.calmSage} />
          </View>
          <View style={styles.reciterInfo}>
            <Text style={styles.reciterNameArabic}>{arabicName || item.reciter_name}</Text>
            <Text style={styles.reciterNameSub}>{item.reciter_name}</Text>
            {item.style && (
              <View style={styles.styleBadge}>
                <Text style={styles.styleText}>{arabicStyle || item.style}</Text>
              </View>
            )}
          </View>
          <Ionicons name="chevron-forward" size={20} color={Palette.mistGrey} />
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[Palette.calmSage, Palette.slateGrey]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={24} color={Palette.pureWhite} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>اختر القارئ</Text>
          <Text style={styles.headerSubtitle}>Choose Your Reciter</Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="headset" size={28} color="rgba(255,255,255,0.3)" />
        </View>
      </LinearGradient>

      {/* List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Palette.calmSage} />
          <Text style={styles.loadingText}>Loading reciters...</Text>
        </View>
      ) : (
        <Animated.View style={[styles.listContainer, { opacity: fadeAnim }]}>
          <FlatList
            data={reciters}
            renderItem={renderReciter}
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
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 1,
    marginTop: 2,
  },
  headerIcon: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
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
    gap: 10,
  },
  reciterCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  reciterGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(130, 155, 140, 0.12)',
  },
  reciterIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(130, 155, 140, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  reciterInfo: {
    flex: 1,
  },
  reciterNameArabic: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.pureWhite,
    marginBottom: 2,
    textAlign: 'left',
  },
  reciterNameSub: {
    fontSize: 14,
    color: Palette.mistGrey,
    marginBottom: 6,
  },
  styleBadge: {
    backgroundColor: 'rgba(130, 155, 140, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  styleText: {
    fontSize: 11,
    color: Palette.calmSage,
    fontWeight: '500',
  },
});
