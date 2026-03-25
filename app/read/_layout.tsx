import { Stack } from 'expo-router';
import { Palette } from '@/constants/theme';

export default function ReadLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Palette.carbonBlack },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="pager" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
