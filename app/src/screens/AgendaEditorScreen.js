import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView,
} from 'react-native';
import { COLORS } from '../colors';

let segCounter = 100;
function newId() { return `seg${++segCounter}`; }

const DEFAULT_SEGS = [
  { id: 's1', label: 'Intro',       ms: 2 * 60_000 },
  { id: 's2', label: 'Main point',  ms: 6 * 60_000 },
  { id: 's3', label: 'Demo',        ms: 5 * 60_000 },
  { id: 's4', label: 'Q & A',       ms: 2 * 60_000 },
];

function fmtMin(ms) {
  const m = Math.floor(ms / 60_000);
  const s = Math.round((ms % 60_000) / 1000);
  return s > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${m}:00`;
}

export function AgendaEditorScreen({ timer, onBack }) {
  const [segs, setSegs] = useState(
    timer.segments.length > 0 ? timer.segments : DEFAULT_SEGS
  );

  const totalPlannedMs = useMemo(() => segs.reduce((s, x) => s + x.ms, 0), [segs]);
  const plannedMin = Math.round(totalPlannedMs / 60_000);
  const talkMin = Math.round(timer.totalMs / 60_000);
  const diff = plannedMin - talkMin;

  // Auto-grow the talk total to fit the agenda (never shrink)
  useEffect(() => {
    if (totalPlannedMs > timer.totalMs) {
      timer.setTotalMs(totalPlannedMs);
    }
  }, [totalPlannedMs]);

  const patch = (i, p) => setSegs(segs.map((s, j) => j === i ? { ...s, ...p } : s));
  const bump = (i, d) => patch(i, { ms: Math.max(30_000, segs[i].ms + d * 60_000) });
  const remove = (i) => setSegs(segs.filter((_, j) => j !== i));
  const addSeg = () =>
    setSegs([...segs, { id: newId(), label: 'New section', ms: 2 * 60_000 }]);

  const save = () => {
    timer.setSegments(segs);
    if (totalPlannedMs > timer.totalMs) timer.setTotalMs(totalPlannedMs);
    onBack();
  };

  const clear = () => {
    timer.setSegments([]);
    onBack();
  };

  const isOver = diff > 0;
  const isUnder = diff < 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>Agenda</Text>
            <Text style={styles.title}>Plan your sections</Text>
          </View>
          <View>
            <Text style={styles.totalMs}>
              {plannedMin}
              <Text style={styles.totalDivider}>/{talkMin}m</Text>
            </Text>
          </View>
        </View>

        {/* Distribution bar */}
        <View style={styles.distBar}>
          <View style={styles.distTrack}>
            {segs.map((s, i) => (
              <View
                key={s.id}
                style={[
                  styles.distSegment,
                  { flex: s.ms, backgroundColor: segColor(i) },
                ]}
              />
            ))}
          </View>
          {totalPlannedMs > 0 && (
            <View
              style={[
                styles.distMark,
                {
                  left: `${Math.min(100, (timer.totalMs / Math.max(totalPlannedMs, timer.totalMs)) * 100)}%`,
                },
              ]}
            />
          )}
        </View>

        {/* Segment list */}
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {segs.map((s, i) => (
            <View key={s.id} style={styles.segRow}>
              <View style={styles.segIndex}>
                <Text style={styles.segIndexText}>{i + 1}</Text>
              </View>
              <TextInput
                value={s.label}
                onChangeText={(t) => patch(i, { label: t })}
                style={styles.segInput}
                placeholderTextColor={COLORS.fgDim}
                selectionColor={COLORS.green}
              />
              <TouchableOpacity onPress={() => bump(i, -1)} style={styles.stepBtn}>
                <Text style={styles.stepText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.segDuration}>{fmtMin(s.ms)}</Text>
              <TouchableOpacity onPress={() => bump(i, +1)} style={styles.stepBtn}>
                <Text style={styles.stepText}>+</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => remove(i)} style={styles.removeBtn}>
                <Text style={styles.removeText}>×</Text>
              </TouchableOpacity>
            </View>
          ))}

          <TouchableOpacity onPress={addSeg} style={styles.addBtn}>
            <Text style={styles.addText}>+ Add section</Text>
          </TouchableOpacity>

          {/* Info banner */}
          {(isOver || isUnder) && (
            <View style={[styles.banner, isOver && styles.bannerWarn]}>
              <Text style={[styles.bannerIcon, { color: isOver ? COLORS.yellow : COLORS.fgDim }]}>
                {isOver ? '≈' : 'ⓘ'}
              </Text>
              <Text style={styles.bannerText}>
                {isOver ? (
                  <>Agenda is{' '}
                    <Text style={{ color: COLORS.yellow, fontFamily: 'SpaceGrotesk_700Bold' }}>
                      {diff} min longer
                    </Text>
                    {' '}than the talk. Total grew to{' '}
                    <Text style={{ color: COLORS.fg, fontFamily: 'SpaceGrotesk_700Bold' }}>
                      {plannedMin} min
                    </Text>
                    {' '}to fit.
                  </>
                ) : (
                  <>You've left{' '}
                    <Text style={{ color: COLORS.fg, fontFamily: 'SpaceGrotesk_700Bold' }}>
                      {Math.abs(diff)} min
                    </Text>
                    {' '}of buffer. Total stays at{' '}
                    <Text style={{ color: COLORS.fg, fontFamily: 'SpaceGrotesk_700Bold' }}>
                      {talkMin} min
                    </Text>
                    .
                  </>
                )}
              </Text>
            </View>
          )}

          <View style={{ height: 16 }} />
        </ScrollView>

        {/* Actions */}
        <View style={styles.actions}>
          {timer.segments.length > 0 && (
            <TouchableOpacity onPress={clear} style={styles.clearBtn}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={save} style={styles.saveBtn}>
            <Text style={styles.saveText}>Save agenda</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

function segColor(i) {
  const hues = ['#4ade80', '#60a5fa', '#f97316', '#a78bfa', '#fb923c', '#34d399'];
  return hues[i % hues.length] + 'cc';
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#2a2d40',
    alignItems: 'center', justifyContent: 'center',
  },
  backText: {
    fontSize: 18, fontWeight: '700', color: COLORS.fg,
  },
  headerText: { flex: 1 },
  eyebrow: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: COLORS.fgDim,
  },
  title: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 22, fontWeight: '700', letterSpacing: -0.4, color: COLORS.fg,
  },
  totalMs: {
    fontFamily: 'JetBrainsMono_700Bold',
    fontSize: 20, fontWeight: '700', color: COLORS.fg,
  },
  totalDivider: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 12, color: COLORS.fgDim, letterSpacing: 1,
  },

  distBar: { marginBottom: 14, position: 'relative' },
  distTrack: {
    height: 10, borderRadius: 5, overflow: 'hidden',
    backgroundColor: '#222535',
    flexDirection: 'row', gap: 2,
  },
  distSegment: { borderRadius: 0 },
  distMark: {
    position: 'absolute', top: -3, bottom: -3,
    width: 2, backgroundColor: COLORS.fg, borderRadius: 1,
  },

  list: { flex: 1 },
  segRow: {
    backgroundColor: '#222535',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  segIndex: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: '#2e3248',
    alignItems: 'center', justifyContent: 'center',
  },
  segIndexText: {
    fontFamily: 'JetBrainsMono_700Bold',
    fontSize: 12, color: COLORS.fgDim,
  },
  segInput: {
    flex: 1,
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 15, color: COLORS.fg,
    padding: 0,
  },
  stepBtn: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#2e3248',
    alignItems: 'center', justifyContent: 'center',
  },
  stepText: { fontSize: 16, fontWeight: '700', color: COLORS.fg, lineHeight: 20 },
  segDuration: {
    fontFamily: 'JetBrainsMono_700Bold',
    fontSize: 15, color: COLORS.fg, minWidth: 48, textAlign: 'center',
  },
  removeBtn: { paddingHorizontal: 4 },
  removeText: { fontSize: 20, color: COLORS.fgDim, lineHeight: 24 },

  addBtn: {
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#3a3e54',
    borderRadius: 16, paddingVertical: 12, paddingHorizontal: 10,
    alignItems: 'center', marginBottom: 12,
  },
  addText: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 14, color: COLORS.fgDim, letterSpacing: 0.5,
  },

  banner: {
    paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12,
    backgroundColor: 'rgba(30,34,55,0.8)',
    borderWidth: 1, borderColor: '#3a3e54',
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginBottom: 8,
  },
  bannerWarn: {
    backgroundColor: 'rgba(60,40,20,0.5)',
    borderColor: 'rgba(120,80,20,0.5)',
  },
  bannerIcon: { fontSize: 14 },
  bannerText: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 12, color: COLORS.fgDim, lineHeight: 18, flex: 1,
  },

  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  clearBtn: {
    paddingVertical: 16, paddingHorizontal: 18, borderRadius: 24,
    backgroundColor: '#222535',
  },
  clearText: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 14, color: COLORS.fgDim,
  },
  saveBtn: {
    flex: 1, paddingVertical: 18, paddingHorizontal: 24, borderRadius: 24,
    backgroundColor: COLORS.fg, alignItems: 'center',
  },
  saveText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 17, color: COLORS.bg, letterSpacing: 0.2,
  },
});
