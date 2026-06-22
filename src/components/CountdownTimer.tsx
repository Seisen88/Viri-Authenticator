import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors, Typography } from '../theme';

interface CountdownTimerProps {
  timeRemaining: number;
  progress: number;
  isExpiring: boolean;
  size?: number;
}

const STROKE_WIDTH = 3;

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  timeRemaining,
  progress,
  isExpiring,
  size = 40,
}) => {
  const radius = (size - STROKE_WIDTH * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);
  const center = size / 2;

  const trackColor = isExpiring ? Colors.expiring + '33' : Colors.gray700;
  const progressColor = isExpiring ? Colors.expiring : Colors.gray300;
  const textColor = isExpiring ? Colors.expiring : Colors.gray400;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={trackColor}
          strokeWidth={STROKE_WIDTH}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={progressColor}
          strokeWidth={STROKE_WIDTH}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      <Text style={[styles.label, { color: textColor, fontSize: size * 0.28 }]}>
        {timeRemaining}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: Typography.fontWeightSemibold,
  },
});
