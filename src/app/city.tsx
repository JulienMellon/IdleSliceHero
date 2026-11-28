import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CityMap } from '@/components/city-map';
import { Toast } from '@/components/game-ui';
import { LOCKED_LOT_TAP, lotView } from '@/components/city-model';
import { LockIcon } from '@/components/icons';
import { cityOf } from '@/content/cities';
import { CityPicker } from '@/components/franchise/city-picker';
import { managersText } from '@/components/franchise/franchise-model';
import { mapArtFor } from '@/components/franchise/map-art';
import { rate } from '@/engine/format';
import { rateSpoken } from '@/components/a11y-labels';
import * as G from '@/engine/game';
import { useGame } from '@/store/game-store';
import { TAP } from '@/components/tap-targets';
import { C, F } from '@/theme';

export default function City() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // U9: the city is drawn from a snapshot that moves once a second (or when rewards change), not on every 200 ms tick
  // the screen subscribes to the second only; the snapshot is read from the store when it changes
  const sec = useGame((s) => Math.floor(s.tickAt / 1000));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `sec` is the key: the game is read when the second moves
  const game = useMemo(() => useGame.getState().game, [sec]);
  const toast = useGame((s) => s.toast);
  const { setActive, build } = useGame.getState();
  // G94: leaving the City takes its toast with it
  useFocusEffect(useCallback(() => () => useGame.setState({ toast: null }), []));
  const city = cityOf(game);
  const { neighbourhoods: NEIGHBORHOODS, fit } = city;
  const built = NEIGHBORHOODS.filter((n) => game.shops[n.id].built).length;
  const mapH = Math.min(height * 0.6, width * 0.84);
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to the shop" onPress={() => router.back()} style={styles.back} testID="back">
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>{city.name}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          onPress={() => router.push('/settings')}
          style={styles.settings}
          testID="open-settings"
        >
          <Text style={{ fontSize: 24, color: '#FFF4E0', fontFamily: F.bold }}>⚙︎</Text>
        </Pressable>
      </View>
      <View style={{ height: mapH + 14, paddingTop: 14, backgroundColor: mapArtFor(city.id).ground }}>
        <CityMap
          game={game}
          width={width}
          height={mapH}
          onFranchised={() => router.back()}
          onPress={(id) => {
            if (game.shops[id].built) {
              setActive(id);
              router.back();
            } else if (
              lotView(
                game,
                NEIGHBORHOODS.find((n) => n.id === id)!,
              ).kind === 'chapter'
            ) {
              // E1b: a lot held by a chapter opens the task list on its Story tab, where the chapter's tasks are
              router.dismissTo(LOCKED_LOT_TAP);
            } else if (build(id)) router.back();
          }}
        />
      </View>
      {/* build refusals ("Nonna takes over in 110 more pizzas") show here, just under the map, so they never cover its tiles (D305) */}
      <View style={styles.listWrap}>
        <ScrollView contentContainerStyle={styles.summary}>
          <Text style={styles.big}>{rate(G.earningsPerSecond(game))}</Text>
          <Text style={styles.small}>
            {built}/{NEIGHBORHOODS.length} pizzerias built · {managersText(NEIGHBORHOODS.filter((n) => game.shops[n.id].managed).length)} · tap one to visit
          </Text>
          {NEIGHBORHOODS.map((n) => {
            const sh = game.shops[n.id];
            const lot = lotView(game, n);
            if (!sh.built) {
              return (
                <Pressable
                  key={n.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${n.name}: ${lot.rowSub}${lot.rowRight ? `. ${lot.rowRight}` : ''}${lot.kind === 'chapter' ? '. Opens the Story tab' : ''}`}
                  accessibilityState={{ disabled: !lot.tappable }}
                  testID={`city-row-${n.id}`}
                  disabled={!lot.tappable}
                  onPress={() => {
                    if (lot.kind === 'chapter') router.dismissTo(LOCKED_LOT_TAP);
                    else if (build(n.id)) router.back();
                  }}
                  style={[styles.row, styles.rowLocked, lot.kind === 'buildable' && { borderColor: C.cheeseDark, borderStyle: 'dashed', opacity: 1 }]}
                >
                  <View style={[styles.dot, { backgroundColor: lot.kind === 'buildable' ? n.color : C.locked }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowName}>{n.name}</Text>
                    <Text style={styles.rowSub}>{lot.rowSub}</Text>
                  </View>
                  {lot.rowRight ? <Text style={[styles.rowEps, { color: C.tomato }]}>{lot.rowRight}</Text> : <LockIcon size={18} color="#E2D9CE" />}
                </Pressable>
              );
            }
            return (
              <Pressable
                key={n.id}
                accessibilityRole="button"
                accessibilityLabel={`${n.name}: ${sh.managed ? rateSpoken(rate(G.shopEarnings(game, n.id))) : 'no manager'}. Visit`}
                testID={`city-row-${n.id}`}
                onPress={() => {
                  setActive(n.id);
                  router.back();
                }}
                style={[styles.row, { borderColor: n.color }]}
              >
                <View style={[styles.dot, { backgroundColor: n.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName}>{n.name}</Text>
                  <Text style={styles.rowSub}>
                    {fit.footprints[sh.footprint].name} · {fit.ovenGrades[sh.grade].name} ovens · {sh.drivers} driver{sh.drivers === 1 ? '' : 's'}
                  </Text>
                </View>
                <Text style={[styles.rowEps, !sh.managed && { color: C.ink }]}>{sh.managed ? rate(G.shopEarnings(game, n.id)) : 'no manager'}</Text>
              </Pressable>
            );
          })}
          <CityPicker game={game} />
        </ScrollView>
        {toast && <Toast compact text={toast.text} top={6} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  listWrap: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: C.tomato,
    borderBottomWidth: 4,
    borderColor: C.tomatoDark,
  },
  // U5: Back and Settings are drawn 44 pt tall, the label in the middle of it
  back: { width: 70, minHeight: TAP.min, justifyContent: 'center' },
  settings: { width: 70, minHeight: TAP.min, alignItems: 'flex-end', justifyContent: 'center' },
  backText: { fontFamily: F.bold, color: '#fff', fontSize: 18 },
  title: { fontFamily: F.bold, color: '#fff', fontSize: 22 },
  count: { width: 70, textAlign: 'right', fontFamily: F.semi, color: '#FFE7C2', fontSize: 16 },
  summary: { padding: 14, alignItems: 'stretch', gap: 6 },
  big: { fontFamily: F.bold, fontSize: 28, color: C.basilDark, textAlign: 'center' },
  small: { fontFamily: F.regular, fontSize: 14, color: C.inkSoft, textAlign: 'center', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 14, borderWidth: 2.5, padding: 10 },
  rowLocked: { borderColor: C.locked, opacity: 0.7 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: C.ink },
  rowName: { fontFamily: F.bold, fontSize: 16, color: C.ink },
  rowSub: { fontFamily: F.regular, fontSize: 12, color: C.inkSoft },
  rowEps: { fontFamily: F.bold, fontSize: 15, color: C.basilDark },
});
