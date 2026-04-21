import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Line, Circle } from 'react-native-svg';
import { COLORS } from '../colors';
import { fmtMs } from '../format';

const GAUGE_W = 280;
const GAUGE_H = 52;
const CX = GAUGE_W / 2;
const CY = GAUGE_H / 2;
const MAX_LEN = CX - 14;

function needleColor(paceMs, tilt) {
  if (paceMs >= 0) {
    return Math.abs(tilt) < 0.08 ? COLORS.fgDim : COLORS.green;
  }
  const mag = Math.abs(tilt);
  if (mag < 0.08) return COLORS.fgDim;
  if (mag < 0.40) return COLORS.yellow;
  if (mag < 0.80) return COLORS.orange;
  return COLORS.red;
}

export function PaceGauge({ paceMs, sensitivityMs = 60_000 }) {
  const norm = Math.max(-1, Math.min(1, paceMs / sensitivityMs));
  const tilt = Math.sign(norm) * Math.pow(Math.abs(norm), 0.75);
  const color = needleColor(paceMs, tilt);
  const needleLen = Math.abs(tilt) * MAX_LEN;
  const goingRight = tilt >= 0;

  const absMs = Math.abs(paceMs);
  const label =
    absMs < 5_000 ? 'On plan'
    : paceMs > 0 ? `${fmtMs(absMs)} ahead`
    : `${fmtMs(absMs)} behind`;

  return (
    <View style={{ alignItems: 'center', marginBottom: 10 }}>
      {/* Gauge track + static elements */}
      <View style={{ width: GAUGE_W, height: GAUGE_H, position: 'relative' }}>
        <Svg width={GAUGE_W} height={GAUGE_H} style={{ position: 'absolute' }}>
          {/* Dashed rail */}
          <Line
            x1={14} y1={CY} x2={GAUGE_W - 14} y2={CY}
            stroke={COLORS.line} strokeWidth={1} strokeDasharray="2 4" opacity={0.5}
          />
          {/* Tick marks at ±25% and ±100% */}
          {[-1, -0.5, 0.5, 1].map((f, i) => (
            <Line
              key={i}
              x1={CX + f * MAX_LEN} y1={CY - 4}
              x2={CX + f * MAX_LEN} y2={CY + 4}
              stroke={COLORS.line} strokeWidth={1} opacity={0.6}
            />
          ))}
          {/* Centre vertical guide (dim) */}
          <Line
            x1={CX} y1={8} x2={CX} y2={GAUGE_H - 8}
            stroke={COLORS.fgDim} strokeWidth={2} strokeLinecap="round" opacity={0.35}
          />
          {/* Hub */}
          <Circle cx={CX} cy={CY} r={3} fill={COLORS.fg} />
        </Svg>

        {/* Needle — a View rectangle from centre toward tip */}
        {needleLen > 0 && (
          <View
            style={{
              position: 'absolute',
              top: CY - 2.5,
              left: goingRight ? CX : CX - needleLen,
              width: needleLen,
              height: 5,
              borderRadius: 3,
              backgroundColor: color,
            }}
          />
        )}

        {/* Tip dot */}
        {needleLen > 0 && (
          <View
            style={{
              position: 'absolute',
              top: CY - 5,
              left: (goingRight ? CX + needleLen : CX - needleLen) - 5,
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: color,
            }}
          />
        )}
      </View>

      {/* Labels row */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          width: GAUGE_W,
          paddingHorizontal: 14,
          marginTop: 4,
        }}
      >
        <Text style={[labelStyle, { color: COLORS.fgDim }]}>slow</Text>
        <Text style={[labelStyle, { fontFamily: 'JetBrainsMono_700Bold', color, letterSpacing: 1 }]}>
          {label}
        </Text>
        <Text style={[labelStyle, { color: COLORS.fgDim }]}>fast</Text>
      </View>
    </View>
  );
}

const labelStyle = {
  fontFamily: 'SpaceGrotesk_600SemiBold',
  fontSize: 9,
  letterSpacing: 2,
  textTransform: 'uppercase',
};
