import { Stack } from 'expo-router';
import { Palette } from '@/constants/theme';

export default function ListenLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Palette.carbonBlack },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="reciters" />
      <Stack.Screen name="surahs" />
      <Stack.Screen name="player" />
    </Stack>
  );
}
