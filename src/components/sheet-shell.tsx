// The one shell every sheet in the SHEETS slot draws through: a dim (a tap on it shuts the sheet), a card with a title, a body that scrolls when it
// is taller than the card, an optional footer above Close, and a 44 pt Close. The report, the layers' info sheet and the University, Industrial and
// Uptown sheets (layers/menu/layer-ui's old LayerSheet) differ only in the props below.
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, F } from '../theme';
import type { CoachTargetRef } from './coach/targets';
import { BUTTON_H } from './layers/menu/layer-model';
import { sheetMaxHeight } from './sheet-height';
import { SHEET_MAX_W } from './tap-targets';

export interface SheetShellProps {
  testID: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** The dim's spoken label. Default `Close <title>`. */
  scrimLabel?: string;
  /** The Close button's testID. Default `<testID>-close`. */
  closeTestID?: string;
  /** The Close button's words. Default "Close". */
  closeLabel?: string;
  /** The coach target for the Close button: its ref callback and its onLayout, passed apart. */
  closeRef?: CoachTargetRef;
  onCloseLayout?: () => void;
  /** What sits between the body and Close (a sheet's own action button). */
  footer?: ReactNode;
  /** Extra title style (a sheet that sets its own size). */
  titleStyle?: StyleProp<TextStyle>;
  /** Cap the title at one line. Default on (the University, Industrial and Uptown sheets); the report and the layer info sheet pass false, as they always drew it. */
  titleOneLine?: boolean;
  /** The gap between the body's children. Default 8. */
  bodyGap?: number;
}

export function SheetShell({
  testID,
  title,
  onClose,
  children,
  scrimLabel = `Close ${title}`,
  closeTestID = `${testID}-close`,
  closeLabel = 'Close',
  closeRef,
  onCloseLayout,
  footer,
  titleStyle,
  titleOneLine = true,
  bodyGap = 8,
}: SheetShellProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <View style={styles.overlay} testID={testID}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={scrimLabel} />
      <View style={[styles.card, { maxHeight: sheetMaxHeight(height, insets) }]}>
        <Text style={[styles.title, titleStyle]} numberOfLines={titleOneLine ? 1 : undefined}>
          {title}
        </Text>
        <ScrollView style={styles.scroll} contentContainerStyle={[styles.body, { gap: bodyGap }]}>
          {children}
        </ScrollView>
        {footer}
        <Pressable ref={closeRef} onLayout={onCloseLayout} testID={closeTestID} accessibilityRole="button" onPress={onClose} style={styles.close}>
          <Text style={styles.closeText}>{closeLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: C.bg,
    borderRadius: 20,
    borderWidth: 4,
    borderColor: C.ink,
    padding: 14,
    width: '100%',
    maxWidth: SHEET_MAX_W,
    gap: 8,
  },
  title: { fontFamily: F.bold, fontSize: 22, color: C.ink, textAlign: 'center' },
  scroll: { flexGrow: 0 },
  body: { gap: 8 },
  close: { height: BUTTON_H, borderRadius: 12, borderWidth: 2, borderColor: C.ink, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  closeText: { fontFamily: F.bold, fontSize: 15, color: C.ink },
});
