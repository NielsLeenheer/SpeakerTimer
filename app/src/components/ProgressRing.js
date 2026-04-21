import React, { useEffect, useRef } from 'react';
import { View, Text, Animated } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { COLORS, stageColor } from '../colors';
import { fmtMs } from '../format';

export function ProgressRing({ remainingMs, totalMs, stage, isOvertime, hasAgenda }) {
  const size = hasAgenda ? 240 : 340;
  const stroke = hasAgenda ? 14 : 18;
  const r = size / 2 - stroke;
  const circumference = 2 * Math.PI * r;
  const ratio = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;
  const dashOffset = circumference * (1 - (isOvertime ? 1 : ratio));
  const color = stageColor(stage);

  // Overtime pulse animation
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!isOvertime) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.45, duration: 500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isOvertime]);

  const fontSize = hasAgenda ? 50 : isOvertime ? 68 : 76;

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        opacity: pulseAnim,
      }}
    >
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        {/* Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={COLORS.line}
          strokeWidth={stroke}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
        {/* Progress */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      {/* Center text */}
      <View
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            fontFamily: 'JetBrainsMono_700Bold',
            fontSize,
            color,
            letterSpacing: hasAgenda ? -2 : -3,
            lineHeight: fontSize * 1.1,
          }}
        >
          {fmtMs(remainingMs, { showSign: isOvertime })}
        </Text>
        <Text
          style={{
            fontFamily: 'SpaceGrotesk_600SemiBold',
            fontSize: 10,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: COLORS.fgDim,
            marginTop: 6,
          }}
        >
          total remaining
        </Text>
      </View>
    </Animated.View>
  );
}
