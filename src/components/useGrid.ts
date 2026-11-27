import { useWindowDimensions } from 'react-native';

/** Width of each tile in a 3-column grid with 16px side padding and 8px gaps. */
export function useTileWidth(columns = 3, padding = 16, gap = 8) {
  const { width } = useWindowDimensions();
  const usable = Math.min(width, 480) - padding * 2 - gap * (columns - 1);
  return Math.floor(usable / columns);
}
