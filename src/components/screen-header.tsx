// The red band at the top of every full screen: a Back button (SCRAPBOOK_HEAD.back wide, 44 pt tall), a title, and an optional slot on the right
// (a count, a button, the diamonds) or the empty spacer that keeps the title centred. `children` sit under the row (the scrapbook's teaser).
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, F } from '../theme';
import { SCRAPBOOK_HEAD } from './endgame/fit-model';
import { SCREEN_HEAD_PAD, TAP } from './tap-targets';

export interface ScreenHeaderProps {
  onBack: () => void;
  backLabel: string;
  backTestID: string;
  /** Nothing when the right slot is the only other thing in the row (the shop). */
  title?: string;
  titleSize?: number;
  /** The right end of the row. */
  right?: ReactNode;
  /** Instead of `right`: an empty box as wide as Back, so the title stays centred. */
  spacer?: boolean;
  paddingVertical?: number;
  children?: ReactNode;
}

export function ScreenHeader({ onBack, backLabel, backTestID, title, titleSize = 22, right, spacer, paddingVertical = 4, children }: ScreenHeaderProps) {
  return (
    <View style={[styles.header, { paddingVertical }]}>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} style={styles.back} testID={backTestID}>
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
        {title !== undefined && <Text style={[styles.title, { fontSize: titleSize }]}>{title}</Text>}
        {spacer ? <View style={styles.spacer} /> : right}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: SCREEN_HEAD_PAD, backgroundColor: C.tomato, borderBottomWidth: 4, borderColor: C.tomatoDark, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // U5: Back is drawn 44 pt tall, the label in the middle of it
  back: { width: SCRAPBOOK_HEAD.back, minHeight: TAP.min, justifyContent: 'center' },
  backText: { fontFamily: F.bold, color: '#fff', fontSize: 18 },
  title: { fontFamily: F.bold, color: '#fff' },
  spacer: { width: SCRAPBOOK_HEAD.back },
});
