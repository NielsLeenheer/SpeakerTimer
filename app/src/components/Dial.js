import React, { useRef } from 'react';
import { View, Text, PanResponder } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { COLORS } from '../colors';

const ARC_START = -135;
const ARC_END = 135;

function toAngle(m, min, max) {
  const t = (m - min) / (max - min);
  return ARC_START + t * (ARC_END - ARC_START);
}

function fromAngle(deg, min, max) {
  const t = Math.min(1, Math.max(0, (deg - ARC_START) / (ARC_END - ARC_START)));
  return Math.round(min + t * (max - min));
}

export function Dial({ minutes, onChange, min = 1, max = 90, accent = COLORS.green, size = 280 }) {
  // Use refs so the PanResponder (created once) always calls latest callbacks
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const handleTouch = useRef((lx, ly) => {
    const cx = size / 2, cy = size / 2;
    const dx = lx - cx, dy = ly - cy;
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
    deg = Math.max(ARC_START, Math.min(ARC_END, deg));
    onChangeRef.current(fromAngle(deg, min, max));
  }).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) =>
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY),
      onPanResponderMove: (evt) =>
        handleTouch(evt.nativeEvent.locationX, evt.nativeEvent.locationY),
    })
  ).current;

  const angle = toAngle(minutes, min, max);
  const rad = size / 2;
  const trackR = rad - 22;
  const arcCircumference = 2 * Math.PI * trackR;

  const trackDash = (270 / 360) * arcCircumference;
  const progressDash = ((angle - ARC_START) / 360) * arcCircumference;

  const thumbA = (angle - 90) * (Math.PI / 180);
  const tx = rad + Math.cos(thumbA) * trackR;
  const ty = rad + Math.sin(thumbA) * trackR;

  const ticks = [];
  for (let i = 0; i <= 54; i++) {
    const deg = ARC_START + (i / 54) * (ARC_END - ARC_START);
    const major = i % 9 === 0;
    const a = (deg - 90) * (Math.PI / 180);
    const r1 = rad - (major ? 14 : 10);
    const r2 = rad - (major ? 3 : 5);
    ticks.push({ a, major, r1, r2 });
  }

  const dialLabels = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    deg: ARC_START + t * (ARC_END - ARC_START),
    val: Math.round(min + t * (max - min)),
  }));

  return (
    <View style={{ width: size, height: size }} {...panResponder.panHandlers}>
      <Svg width={size} height={size}>
        {/* Faint arc track */}
        <Circle
          cx={rad} cy={rad} r={trackR}
          fill="none"
          stroke={COLORS.line}
          strokeWidth="2"
          strokeDasharray={`${trackDash} 99999`}
          strokeDashoffset={0}
          rotation={ARC_START - 90}
          origin={`${rad}, ${rad}`}
          strokeLinecap="round"
        />
        {/* Filled progress arc */}
        <Circle
          cx={rad} cy={rad} r={trackR}
          fill="none"
          stroke={accent}
          strokeWidth="6"
          strokeDasharray={`${progressDash} 99999`}
          strokeDashoffset={0}
          rotation={ARC_START - 90}
          origin={`${rad}, ${rad}`}
          strokeLinecap="round"
        />
        {/* Ticks */}
        {ticks.map((t, i) => (
          <Line
            key={i}
            x1={rad + Math.cos(t.a) * t.r1}
            y1={rad + Math.sin(t.a) * t.r1}
            x2={rad + Math.cos(t.a) * t.r2}
            y2={rad + Math.sin(t.a) * t.r2}
            stroke={COLORS.fgDim}
            strokeOpacity={t.major ? 0.55 : 0.22}
            strokeWidth={t.major ? 2 : 1}
          />
        ))}
        {/* Axis labels */}
        {dialLabels.map((l, i) => {
          const a = (l.deg - 90) * (Math.PI / 180);
          const lr = rad - 38;
          return (
            <SvgText
              key={i}
              x={rad + Math.cos(a) * lr}
              y={rad + Math.sin(a) * lr}
              fill={COLORS.fgDim}
              fontSize={11}
              textAnchor="middle"
              alignmentBaseline="middle"
              opacity={0.6}
            >
              {l.val}
            </SvgText>
          );
        })}
        {/* Thumb */}
        <Circle cx={tx} cy={ty} r={14} fill={accent} />
        <Circle cx={tx} cy={ty} r={14} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={2} />
      </Svg>

      {/* Centre readout — uses RN Text so custom fonts work reliably */}
      <View
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <Text
          style={{
            fontFamily: 'JetBrainsMono_700Bold',
            fontSize: size * 0.26,
            color: COLORS.fg,
            letterSpacing: -2,
            lineHeight: size * 0.32,
          }}
        >
          {minutes}
        </Text>
        <Text
          style={{
            fontFamily: 'SpaceGrotesk_600SemiBold',
            fontSize: 13,
            letterSpacing: 3,
            textTransform: 'uppercase',
            color: COLORS.fgDim,
            marginTop: 4,
          }}
        >
          minutes
        </Text>
      </View>
    </View>
  );
}
