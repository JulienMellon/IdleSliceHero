// The layers' info sheets (SHEETS slot): one card for the open layer. What it is, the numbers, what to buy to do better. Built only while open.
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useGame } from '../../store/game-store';
import { C, F } from '../../theme';
import { TAP } from '../tap-targets';
import { SheetShell } from '../sheet-shell';
import { LABELS } from './layer-text';
import { sheetModel } from './sheet-model';
import { closeLayerSheet, useLayerSheet, type SheetKind } from './sheet-state';
import { gameNow } from '../../engine/clock';

function Sheet({ kind }: { kind: SheetKind }) {
  const game = useGame((s) => s.game);
  const m = sheetModel(kind, game, gameNow());
  return (
    <SheetShell
      testID={`layer-sheet-${kind}`}
      title={m.title}
      onClose={closeLayerSheet}
      scrimLabel="Close"
      closeTestID="close-layer-sheet"
      closeLabel={LABELS.close}
      titleStyle={styles.title}
      titleOneLine={false}
      footer={
        m.action ? (
          <Pressable
            testID="layer-action"
            accessibilityRole="button"
            accessibilityState={{ disabled: !m.action.enabled }}
            onPress={() => {
              if (!m.action?.enabled) return;
              if (useGame.getState().startRival(game.active)) closeLayerSheet();
            }}
            style={[styles.start, !m.action.enabled && styles.startWait]}
          >
            <Text style={styles.startText}>{m.action.label}</Text>
          </Pressable>
        ) : null
      }
    >
      {m.speaker ? <Text style={styles.speaker}>{m.speaker}</Text> : null}
      <Text style={styles.text}>{m.body}</Text>
      <View style={styles.rows}>
        {m.rows.map((r) => (
          <View key={r.key} style={styles.row} testID={`layer-row-${r.key}`}>
            <Text style={styles.label} numberOfLines={1}>
              {r.label}
            </Text>
            <Text style={styles.value} numberOfLines={1}>
              {r.value}
            </Text>
          </View>
        ))}
      </View>
      <Text style={styles.head}>{LABELS.buyBetter}</Text>
      {m.buys.map((b) => (
        <View key={b.key} style={styles.buy} testID={`layer-buy-${b.key}`}>
          <Text style={styles.buyTitle}>{b.title}</Text>
          <Text style={styles.small}>{b.line}</Text>
        </View>
      ))}
    </SheetShell>
  );
}

export const LayerInfoSheet = memo(function LayerInfoSheet() {
  const kind = useLayerSheet();
  return kind ? <Sheet kind={kind} /> : null;
});

const styles = StyleSheet.create({
  title: { fontSize: 20, lineHeight: 24 },
  speaker: { fontFamily: F.bold, fontSize: 12, color: C.tomatoDark },
  text: { fontFamily: F.regular, fontSize: 13, lineHeight: 17, color: C.ink },
  rows: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 2, borderColor: C.ink, padding: 8, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 22 },
  label: { flex: 1, fontFamily: F.semi, fontSize: 13, color: C.inkSoft },
  value: { fontFamily: F.bold, fontSize: 14, color: C.ink, textAlign: 'right' },
  head: { fontFamily: F.bold, fontSize: 14, color: C.basilDark },
  buy: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1.5, borderColor: C.lockedDark, padding: 8, gap: 1 },
  buyTitle: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  small: { fontFamily: F.regular, fontSize: 12, lineHeight: 15, color: C.inkSoft },
  start: {
    height: TAP.min,
    borderRadius: 12,
    backgroundColor: C.tomato,
    borderWidth: 2,
    borderColor: C.tomatoDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startWait: { backgroundColor: C.locked, borderColor: C.lockedDark },
  startText: { fontFamily: F.bold, fontSize: 15, color: '#fff' },
});
