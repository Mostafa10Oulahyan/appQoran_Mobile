import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import 'react-native-reanimated';
import { Palette } from '@/constants/theme';
import { AudioProvider } from '@/context/AudioContext';
import GlobalMiniPlayer from '@/components/GlobalMiniPlayer';

export default function RootLayout() {
  return (
    <AudioProvider>
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Palette.carbonBlack },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" options={{ animation: 'fade' }} />
          <Stack.Screen name="home" options={{ animation: 'fade' }} />
          <Stack.Screen name="listen" />
          <Stack.Screen name="read" />
        </Stack>
        <GlobalMiniPlayer />
      </View>
      <StatusBar style="light" />
    </AudioProvider>
  );
}
