import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  useWindowDimensions,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Palette } from '@/constants/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(50)).current;
  const cardScale1 = useRef(new Animated.Value(0.8)).current;
  const cardScale2 = useRef(new Animated.Value(0.8)).current;
  const cardOpacity1 = useRef(new Animated.Value(0)).current;
  const cardOpacity2 = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(slideUp, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
      Animated.stagger(150, [
        Animated.parallel([
          Animated.spring(cardScale1, {
            toValue: 1,
            friction: 6,
            tension: 40,
            useNativeDriver: true,
          }),
          Animated.timing(cardOpacity1, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.spring(cardScale2, {
            toValue: 1,
            friction: 6,
            tension: 40,
            useNativeDriver: true,
          }),
          Animated.timing(cardOpacity2, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Palette.carbonBlack, Palette.slateGrey, Palette.carbonBlack]}
        locations={[0, 0.5, 1]}
        style={styles.gradient}
      >
        {/* Decorative circles */}
        <View style={styles.decorCircle1} />
        <View style={styles.decorCircle2} />

        {/* Header section */}
        <Animated.View
          style={[
            styles.headerSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideUp }],
            },
          ]}
        >
          {/* Logo */}
          <View style={styles.iconContainer}>
            <Image
              source={require('@/assets/images/quran-logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.title}>القرآن الكريم</Text>
          <Text style={styles.subtitle}>The Noble Quran</Text>
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Ionicons name="star" size={12} color={Palette.calmSage} />
            <View style={styles.dividerLine} />
          </View>
        </Animated.View>

        {/* Choice Cards */}
        <View style={[styles.cardsContainer, { width: Math.min(width - 48, 500) }]}>
          {/* Listen Card */}
          <Animated.View
            style={[
              styles.cardWrapper,
              {
                opacity: cardOpacity1,
                transform: [{ scale: cardScale1 }],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => router.push('/listen/reciters')}
            >
              <LinearGradient
                colors={[Palette.calmSage, Palette.sageDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardGradient}
              >
                <View style={styles.cardIconBg}>
                  <Ionicons name="headset" size={36} color={Palette.pureWhite} />
                </View>
                <Text style={styles.cardTitle}>استمع</Text>
                <Text style={styles.cardTitleEn}>Listen</Text>
                <Text style={styles.cardDesc}>
                  Choose your favorite Qari{'\n'}and listen to the recitation
                </Text>
                <View style={styles.cardArrow}>
                  <Ionicons name="arrow-forward" size={20} color={Palette.pureWhite} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* Read Card */}
          <Animated.View
            style={[
              styles.cardWrapper,
              {
                opacity: cardOpacity2,
                transform: [{ scale: cardScale2 }],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => router.push('/read')}
            >
              <LinearGradient
                colors={[Palette.slateGrey, Palette.carbonBlack]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardGradient}
              >
                <View style={[styles.cardIconBg, { backgroundColor: 'rgba(130, 155, 140, 0.3)' }]}>
                  <Ionicons name="book-outline" size={36} color={Palette.calmSage} />
                </View>
                <Text style={styles.cardTitle}>اقرأ</Text>
                <Text style={styles.cardTitleEn}>Read</Text>
                <Text style={styles.cardDesc}>
                  Read the Quran with{'\n'}beautiful Uthmani script
                </Text>
                <View style={[styles.cardArrow, { backgroundColor: 'rgba(130, 155, 140, 0.25)' }]}>
                  <Ionicons name="arrow-forward" size={20} color={Palette.calmSage} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>

      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    paddingTop: 60,
    paddingBottom: 30,
    alignItems: 'center',
    overflow: 'hidden',
  },
  decorCircle1: {
    position: 'absolute',
    top: -100,
    right: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(130, 155, 140, 0.06)',
  },
  decorCircle2: {
    position: 'absolute',
    bottom: -50,
    left: -100,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(130, 155, 140, 0.04)',
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(130, 155, 140, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    overflow: 'hidden',
  },
  logoImage: {
    width: 80,
    height: 80,
  },
  title: {
    fontSize: 40,
    fontWeight: '700',
    color: Palette.pureWhite,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: Palette.mistGrey,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginBottom: 16,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    width: 40,
    height: 1,
    backgroundColor: Palette.calmSage,
    opacity: 0.4,
  },
  cardsContainer: {
    gap: 16,
  },
  cardWrapper: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  cardGradient: {
    padding: 20,
    borderRadius: 20,
    minHeight: 130,
    position: 'relative',
  },
  cardIconBg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: Palette.pureWhite,
    textAlign: 'right',
    position: 'absolute',
    top: 24,
    right: 24,
  },
  cardTitleEn: {
    fontSize: 22,
    fontWeight: '600',
    color: Palette.pureWhite,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.75)',
    lineHeight: 20,
  },
  cardArrow: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
