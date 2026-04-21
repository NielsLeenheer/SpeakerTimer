import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView,
} from 'react-native';
import { COLORS } from '../colors';
import { Dial } from '../components/Dial';

const PRESETS = [5, 10, 15, 20, 30, 45];

export function SetupTimeScreen({ timer, onAgenda }) {
  const [minutes, setMinutes] = useState(Math.max(1, Math.round(timer.totalMs / 60_000)));

  const hasAgenda = timer.segments.length > 0;
  const plannedMin = hasAgenda
    ? Math.round(timer.segments.reduce((s, x) => s + x.ms, 0) / 60_000)
    : 0;

  const handleStart = () => {
    timer.setTotalMs(minutes * 60_000);
    // Small delay ensures setTotalMs state update propagates before start
    setTimeout(timer.start, 0);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Set your talk</Text>
          <Text style={styles.title}>How long you got?</Text>
        </View>

        {/* Dial */}
        <View style={styles.dialWrapper}>
          <Dial minutes={minutes} onChange={setMinutes} min={1} max={90} />
        </View>

        {/* Preset chips */}
        <View style={styles.presets}>
          {PRESETS.map((m) => (
            <TouchableOpacity
              key={m}
              onPress={() => setMinutes(m)}
              style={[styles.preset, minutes === m && styles.presetActive]}
            >
              <Text style={[styles.presetText, minutes === m && styles.presetTextActive]}>
                {m}m
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Agenda row */}
        <TouchableOpacity style={styles.agendaRow} onPress={onAgenda}>
          <View style={styles.agendaLeft}>
            <View style={styles.agendaIcon}>
              <Text style={styles.agendaIconText}>≡</Text>
            </View>
            <Text style={styles.agendaLabel}>
              {hasAgenda ? `Agenda · ${timer.segments.length} sections` : 'Add an agenda'}
            </Text>
          </View>
          <Text style={styles.agendaMeta}>
            {hasAgenda ? `${plannedMin}m plan →` : 'optional →'}
          </Text>
        </TouchableOpacity>

        {/* Start button */}
        <TouchableOpacity style={styles.startBtn} onPress={handleStart} activeOpacity={0.85}>
          <Text style={styles.startText}>Start ▸</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 16,
  },
  eyebrow: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 11,
    letterSpacing: 3,
    textTransform: 'uppercase',
    color: COLORS.fgDim,
  },
  title: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: COLORS.fg,
    marginTop: 6,
  },
  dialWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 14,
  },
  preset: {
    backgroundColor: '#2a2d40',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  presetActive: {
    backgroundColor: COLORS.fg,
  },
  presetText: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 13,
    color: COLORS.fg,
  },
  presetTextActive: {
    color: COLORS.bg,
  },
  agendaRow: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: '#2e3248',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  agendaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  agendaIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#282c3f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  agendaIconText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.fg,
  },
  agendaLabel: {
    fontFamily: 'SpaceGrotesk_600SemiBold',
    fontSize: 15,
    color: COLORS.fg,
  },
  agendaMeta: {
    fontFamily: 'JetBrainsMono_700Bold',
    fontSize: 13,
    color: COLORS.fgDim,
  },
  startBtn: {
    width: '100%',
    backgroundColor: COLORS.green,
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 32,
    alignItems: 'center',
    shadowColor: COLORS.green,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  startText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 20,
    color: COLORS.bg,
    letterSpacing: 0.3,
  },
});
