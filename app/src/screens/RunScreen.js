import React, { useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, stageColor } from '../colors';
import { fmtMs } from '../format';
import { ProgressRing } from '../components/ProgressRing';
import { PaceGauge } from '../components/PaceGauge';

const NEXT_SIZE = 88;
const PAUSE_SIZE = 56;

export function RunScreen({ timer, checkoffs, setCheckoffs, onReset }) {
  const {
    phase, stage, remainingMs, elapsedMs, totalMs,
    isOvertime, segments, pause, resume,
  } = timer;

  const color = stageColor(stage);
  const hasAgenda = segments.length > 0;
  const activeIdx = hasAgenda ? segments.findIndex((s) => checkoffs[s.id] == null) : -1;
  const allDone = hasAgenda && activeIdx === -1;

  // Planned elapsed at the START of each segment
  const plannedStarts = useMemo(() => {
    const out = [];
    let acc = 0;
    for (const s of segments) { out.push(acc); acc += s.ms; }
    return out;
  }, [segments]);

  // Pace vs plan (positive = ahead, negative = behind)
  let paceMs = 0;
  if (hasAgenda && !allDone) {
    const checkedCount = segments.filter((s) => checkoffs[s.id] != null).length;
    if (checkedCount > 0) {
      const plannedByNow = plannedStarts[checkedCount];
      const actualByNow = checkoffs[segments[checkedCount - 1].id];
      paceMs = plannedByNow - actualByNow;
    }
  }

  const checkItem = useCallback((i) => {
    const s = segments[i];
    if (!s) return;
    setCheckoffs((prev) => {
      if (prev[s.id] != null) {
        const { [s.id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [s.id]: elapsedMs };
    });
  }, [segments, elapsedMs]);

  const prevItem = useCallback(() => {
    let lastIdx = -1;
    segments.forEach((s, i) => { if (checkoffs[s.id] != null) lastIdx = i; });
    if (lastIdx >= 0) checkItem(lastIdx);
  }, [segments, checkoffs, checkItem]);

  const hasPrev = segments.some((s) => checkoffs[s.id] != null);

  // Auto-scroll the agenda list so the active item is at the top
  const scrollRef = useRef(null);
  const itemLayouts = useRef({});
  useEffect(() => {
    if (activeIdx < 0 || !scrollRef.current) return;
    const layout = itemLayouts.current[activeIdx];
    if (layout) {
      scrollRef.current.scrollTo({ y: Math.max(0, layout.y - 4), animated: true });
    }
  }, [activeIdx]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <Text style={[styles.stagePill, { color: phase === 'paused' ? COLORS.fgDim : color }]}>
            {phase === 'paused' ? '◼ Paused' : isOvertime ? 'Overtime' : stage}
          </Text>
          <TouchableOpacity onPress={onReset}>
            <Text style={styles.resetBtn}>Reset ↺</Text>
          </TouchableOpacity>
        </View>

        {/* Progress ring */}
        <View style={[styles.ringWrapper, !hasAgenda && styles.ringWrapperFlex]}>
          <ProgressRing
            remainingMs={remainingMs}
            totalMs={totalMs}
            stage={stage}
            isOvertime={isOvertime}
            hasAgenda={hasAgenda}
          />
        </View>

        {/* Elapsed / target — no-agenda only */}
        {!hasAgenda && (
          <View style={styles.elapsedRow}>
            <View style={styles.elapsedCell}>
              <Text style={styles.elapsedLabel}>Elapsed</Text>
              <Text style={styles.elapsedValue}>{fmtMs(elapsedMs)}</Text>
            </View>
            <View style={styles.elapsedCell}>
              <Text style={styles.elapsedLabel}>Target</Text>
              <Text style={styles.elapsedValue}>{fmtMs(totalMs)}</Text>
            </View>
          </View>
        )}

        {/* Pace gauge */}
        {hasAgenda && !allDone && (
          <PaceGauge paceMs={paceMs} sensitivityMs={60_000} />
        )}

        {/* Agenda list */}
        {hasAgenda && (
          <View style={styles.agendaArea}>
            <ScrollView
              ref={scrollRef}
              style={styles.agendaScroll}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: NEXT_SIZE + 48 }}
            >
              {segments.map((s, i) => (
                <AgendaItem
                  key={s.id}
                  seg={s}
                  index={i}
                  isActive={i === activeIdx}
                  isDone={checkoffs[s.id] != null}
                  checkoff={checkoffs[s.id]}
                  plannedAt={plannedStarts[i] + s.ms}
                  elapsedMs={elapsedMs}
                  isRunning={phase === 'running'}
                  prevCheckoff={i === 0 ? 0 : (checkoffs[segments[i - 1]?.id] ?? elapsedMs)}
                  onPress={() => checkItem(i)}
                  onLayout={(e) => { itemLayouts.current[i] = e.nativeEvent.layout; }}
                />
              ))}
            </ScrollView>

            {/* Fade gradient over the list bottom */}
            <LinearGradient
              colors={[
                'rgba(24,27,40,0)',
                'rgba(24,27,40,0.85)',
                'rgba(24,27,40,1)',
              ]}
              style={styles.fade}
              pointerEvents="none"
            />
          </View>
        )}

        {/* Controls — with agenda */}
        {hasAgenda && (
          <View style={styles.controlsRow}>
            {/* Prev */}
            <TouchableOpacity
              onPress={prevItem}
              disabled={!hasPrev}
              style={[styles.sideBtn, { opacity: hasPrev ? 1 : 0.35 }]}
            >
              <Text style={styles.sideBtnText}>←</Text>
            </TouchableOpacity>

            {/* Next (centered, large) */}
            <TouchableOpacity
              onPress={() => checkItem(activeIdx)}
              disabled={activeIdx === -1}
              style={[
                styles.nextBtn,
                activeIdx === -1 && styles.nextBtnDisabled,
              ]}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.nextBtnText,
                  activeIdx === -1 && { color: COLORS.fgDim },
                ]}
              >
                →
              </Text>
            </TouchableOpacity>

            {/* Pause / Resume */}
            <TouchableOpacity
              onPress={phase === 'running' ? pause : resume}
              style={[
                styles.sideBtn,
                phase !== 'running' && { backgroundColor: color },
              ]}
            >
              <Text
                style={[
                  styles.sideBtnText,
                  phase !== 'running' && { color: COLORS.bg },
                ]}
              >
                {phase === 'running' ? '❙❙' : '▶'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Pause-only — no agenda */}
        {!hasAgenda && (
          <View style={styles.pauseOnly}>
            <TouchableOpacity
              onPress={phase === 'running' ? pause : resume}
              style={[
                styles.pauseOnlyBtn,
                phase !== 'running' && { backgroundColor: color },
              ]}
            >
              <Text
                style={[
                  styles.pauseOnlyText,
                  phase !== 'running' && { color: COLORS.bg },
                ]}
              >
                {phase === 'running' ? '❙❙' : '▶'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────
// AgendaItem — one row in the agenda list
// ─────────────────────────────────────────────────────────────
function AgendaItem({
  seg, index, isActive, isDone, checkoff, plannedAt,
  elapsedMs, isRunning, prevCheckoff, onPress, onLayout,
}) {
  // Per-item pace once done
  let perPace = null;
  if (isDone && checkoff != null) perPace = plannedAt - checkoff;

  // Live progress for the active item
  let liveRatio = 0;
  let liveBarColor = COLORS.green;
  let liveDelta = 0;
  let liveOvertime = false;

  if (isActive) {
    const sectionStart = prevCheckoff ?? 0;
    const elapsedInSec = Math.max(0, elapsedMs - sectionStart);
    liveRatio = seg.ms > 0 ? Math.min(1, elapsedInSec / seg.ms) : 0;
    liveDelta = seg.ms - elapsedInSec;
    liveOvertime = elapsedInSec > seg.ms;
    const pct = seg.ms > 0 ? elapsedInSec / seg.ms : 0;
    if (pct >= 1.3)       liveBarColor = COLORS.red;
    else if (pct >= 1.0)  liveBarColor = COLORS.orange;
    else if (pct >= 0.85) liveBarColor = COLORS.yellow;
    else                  liveBarColor = COLORS.green;
  }

  // Pulse animation when active & overtime
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (isActive && liveOvertime && isRunning) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.6, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isActive, liveOvertime, isRunning]);

  const checkboxBorderColor = isDone
    ? 'transparent'
    : isActive ? liveBarColor : COLORS.line;

  return (
    <Animated.View style={{ opacity: pulseAnim }} onLayout={onLayout}>
      <TouchableOpacity
        onPress={onPress}
        style={[
          styles.item,
          isActive && styles.itemActive,
          isDone && styles.itemDone,
        ]}
        activeOpacity={0.8}
      >
        <View style={styles.itemRow}>
          {/* Checkbox */}
          <View
            style={[
              styles.checkbox,
              isDone && { backgroundColor: COLORS.green, borderColor: 'transparent' },
              !isDone && { borderColor: checkboxBorderColor },
            ]}
          >
            {isDone && <Text style={styles.checkmark}>✓</Text>}
          </View>

          {/* Label */}
          <Text
            style={[
              styles.itemLabel,
              isActive && styles.itemLabelActive,
              isDone && styles.itemLabelDone,
            ]}
            numberOfLines={1}
          >
            {seg.label}
          </Text>

          {/* Right stat */}
          <View style={styles.stat}>
            <Text
              style={[
                styles.statValue,
                {
                  color: isDone
                    ? (perPace != null && perPace >= 0 ? COLORS.green : COLORS.orange)
                    : isActive ? liveBarColor : COLORS.fgDim,
                },
              ]}
            >
              {isDone
                ? (perPace === 0
                    ? 'on time'
                    : perPace > 0
                      ? `+${fmtMs(perPace)}`
                      : `−${fmtMs(-perPace)}`)
                : isActive
                  ? (liveOvertime ? `−${fmtMs(-liveDelta)}` : fmtMs(liveDelta))
                  : fmtMs(seg.ms)}
            </Text>
            <Text style={styles.statLabel}>
              {isDone
                ? (perPace != null && perPace >= 0 ? 'ahead' : 'behind')
                : isActive
                  ? (liveOvertime ? 'over' : 'left')
                  : 'planned'}
            </Text>
          </View>
        </View>

        {/* Live progress bar (active only) */}
        {isActive && (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${liveRatio * 100}%`, backgroundColor: liveBarColor },
              ]}
            />
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  stagePill: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 11,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  resetBtn: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: COLORS.fgDim,
  },

  ringWrapper: {
    alignItems: 'center',
    marginBottom: 8,
  },
  ringWrapperFlex: {
    flex: 1,
    justifyContent: 'center',
  },

  elapsedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 22,
  },
  elapsedCell: { alignItems: 'center' },
  elapsedLabel: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: COLORS.fgDim,
    marginBottom: 2,
  },
  elapsedValue: {
    fontFamily: 'JetBrainsMono_700Bold',
    fontSize: 14,
    color: COLORS.fgDim,
  },

  agendaArea: {
    flex: 1,
    position: 'relative',
    marginBottom: 12,
    minHeight: 0,
  },
  agendaScroll: {
    flex: 1,
  },
  fade: {
    position: 'absolute',
    left: 0, right: 0, bottom: 0,
    height: NEXT_SIZE + 56,
    pointerEvents: 'none',
  },

  // Controls
  controlsRow: {
    position: 'absolute',
    left: 0, right: 0, bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  sideBtn: {
    width: PAUSE_SIZE,
    height: PAUSE_SIZE,
    borderRadius: PAUSE_SIZE / 2,
    backgroundColor: '#282c3f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideBtnText: {
    fontSize: PAUSE_SIZE * 0.38,
    fontWeight: '700',
    color: COLORS.fg,
  },
  nextBtn: {
    width: NEXT_SIZE,
    height: NEXT_SIZE,
    borderRadius: NEXT_SIZE / 2,
    backgroundColor: COLORS.fg,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  nextBtnDisabled: {
    backgroundColor: '#282c3f',
    shadowOpacity: 0,
    elevation: 0,
    opacity: 0.4,
  },
  nextBtnText: {
    fontSize: NEXT_SIZE * 0.42,
    fontWeight: '700',
    color: COLORS.bg,
    lineHeight: NEXT_SIZE * 0.5,
  },

  pauseOnly: {
    alignItems: 'center',
    marginTop: 8,
  },
  pauseOnlyBtn: {
    width: PAUSE_SIZE,
    height: PAUSE_SIZE,
    borderRadius: PAUSE_SIZE / 2,
    backgroundColor: '#282c3f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseOnlyText: {
    fontSize: PAUSE_SIZE * 0.32,
    color: COLORS.fg,
  },

  // Agenda item
  item: {
    borderRadius: 12,
    paddingTop: 10,
    paddingHorizontal: 12,
    paddingBottom: 10,
    marginBottom: 4,
    backgroundColor: 'transparent',
  },
  itemActive: {
    backgroundColor: '#262b3c',
    paddingBottom: 14,
  },
  itemDone: {
    opacity: 0.65,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkmark: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.bg,
    lineHeight: 18,
  },
  itemLabel: {
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 15,
    color: COLORS.fg,
    letterSpacing: -0.2,
    flex: 1,
  },
  itemLabelActive: {
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  itemLabelDone: {
    color: COLORS.fgDim,
  },
  stat: {
    alignItems: 'flex-end',
    minWidth: 72,
  },
  statValue: {
    fontFamily: 'JetBrainsMono_700Bold',
    fontSize: 13,
    fontWeight: '700',
  },
  statLabel: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 9,
    color: COLORS.fgDim,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: 1,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2e3248',
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
