// A short message that floats in the open sky of the shop scene.
import { StyleSheet, Text, View } from 'react-native';

import { C, F } from '../theme';

export function Toast({ text, top, compact }: { text: string; top: number; compact?: boolean }) {
  return (
    <View testID="toast" style={[styles.toast, compact && styles.toastCompact, { top }]} pointerEvents="none">
      <Text style={[styles.toastText, compact && { fontSize: 13 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: C.ink,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff',
  },
  toastCompact: { paddingVertical: 4, paddingHorizontal: 14, borderRadius: 14 },
  toastText: { fontFamily: F.semi, color: '#fff', fontSize: 15 },
});
