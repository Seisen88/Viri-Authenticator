import React from 'react';
import Svg, { Rect, Path, Defs, LinearGradient, Stop, Circle, G } from 'react-native-svg';

interface AppLogoProps {
  size?: number;
}

export const AppLogo: React.FC<AppLogoProps> = ({ size = 120 }) => (
  <Svg width={size} height={size} viewBox="0 0 200 200">
    <Defs>
      {/* Near-black with a hint of depth — pure black reads as void on dark wallpapers */}
      <LinearGradient id="viri_bg" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#1A1A1A" />
        <Stop offset="1" stopColor="#000000" />
      </LinearGradient>
    </Defs>

    {/* Rounded square tile — same proportions as Google app icons */}
    <Rect x="0" y="0" width="200" height="200" rx="46" ry="46" fill="url(#viri_bg)" />

    {/* Subtle top-edge specular so the tile lifts off any background */}
    <Rect x="0" y="0" width="200" height="88" rx="46" ry="46" fill="white" fillOpacity="0.04" />

    {/*
      Timer arc ring — 300° sweep with a 60° gap at the bottom.
      This directly references the TOTP countdown concept.
      Rotation of 120° moves the default east-start to the 7-o'clock position
      so the gap lands symmetrically at the bottom (5–7 o'clock).
    */}
    <G rotation="120" origin="100,100">
      <Circle
        cx="100" cy="100" r="60"
        fill="none"
        stroke="white"
        strokeWidth="10"
        strokeDasharray="314.16 62.83"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
    </G>

    {/*
      Filled end-caps at (70,152) and (130,152) — the arc's open endpoints.
      These are the computed positions of the 7-o'clock and 5-o'clock points
      on the r=60 circle, giving the ring a finished "dial" look.
    */}
    <Circle cx="70"  cy="152" r="5" fill="white" fillOpacity="0.92" />
    <Circle cx="130" cy="152" r="5" fill="white" fillOpacity="0.92" />

    {/*
      Bold "V" — app initial for Viri, also echoes a downward tick/check.
      Stroke is slightly thicker than the ring so the letter reads as the
      primary element.
    */}
    <Path
      d="M 73,67 L 100,127 L 127,67"
      fill="none"
      stroke="white"
      strokeWidth="13"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);
