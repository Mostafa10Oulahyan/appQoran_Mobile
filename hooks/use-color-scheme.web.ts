// Force light mode for web - always return 'light' regardless of system preference
export function useColorScheme() {
  return 'light' as const;
}
