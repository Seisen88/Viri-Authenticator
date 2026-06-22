import React from 'react';
import Svg, { Circle, Path, Line, G, Rect, Polyline } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

export const SearchIcon: React.FC<IconProps> = ({ size = 18, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="10.5" cy="10.5" r="6.5" stroke={color} strokeWidth="2" />
    <Path d="M19 19L15.5 15.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
  </Svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ size = 18, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth="2" />
    <Path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    />
  </Svg>
);

export const ArrowLeftIcon: React.FC<IconProps> = ({ size = 18, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 12H5" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Path d="M5 12L12 19" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Path d="M5 12L12 5" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 14, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    <Path d="M6 6L18 18" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
  </Svg>
);

export const PlusIcon: React.FC<IconProps> = ({ size = 18, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 5V19" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    <Path d="M5 12H19" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
  </Svg>
);

export const ListViewIcon: React.FC<IconProps> = ({ size = 16, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M8 6H20" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Path d="M8 12H20" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Path d="M8 18H20" stroke={color} strokeWidth="2" strokeLinecap="round" />
    <Circle cx="4" cy="6" r="1.5" fill={color} />
    <Circle cx="4" cy="12" r="1.5" fill={color} />
    <Circle cx="4" cy="18" r="1.5" fill={color} />
  </Svg>
);

export const GridViewIcon: React.FC<IconProps> = ({ size = 16, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <G>
      <Path d="M3 3H10V10H3V3Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M14 3H21V10H14V3Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M3 14H10V21H3V14Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M14 14H21V21H14V14Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </G>
  </Svg>
);

// --- Onboarding illustration icons ---

export const OnboardShieldIcon: React.FC<IconProps> = ({ size = 80, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
    {/* Shield outline */}
    <Path
      d="M 40,6 L 70,18 L 70,42 Q 70,62 40,74 Q 10,62 10,42 L 10,18 Z"
      stroke={color} strokeWidth="3.5" strokeLinejoin="round" strokeOpacity="0.9"
      fill="none"
    />
    {/* Lock shackle */}
    <Path
      d="M 32,40 L 32,34 Q 32,26 40,26 Q 48,26 48,34 L 48,40"
      stroke={color} strokeWidth="3.5" strokeLinecap="round" fill="none"
    />
    {/* Lock body */}
    <Rect x="29" y="40" width="22" height="18" rx="4" ry="4" fill={color} fillOpacity="0.9" />
    {/* Keyhole */}
    <Circle cx="40" cy="47" r="2.5" fill="#000000" fillOpacity="0.7" />
    <Rect x="38.5" y="49" width="3" height="5" rx="1" fill="#000000" fillOpacity="0.7" />
  </Svg>
);

export const OnboardCameraIcon: React.FC<IconProps> = ({ size = 80, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
    {/* Camera body */}
    <Rect x="8" y="22" width="64" height="44" rx="7" ry="7"
      stroke={color} strokeWidth="3.5" strokeOpacity="0.9" />
    {/* Viewfinder bump */}
    <Path d="M 30,22 L 30,16 Q 30,13 33,13 L 47,13 Q 50,13 50,16 L 50,22"
      stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    {/* Lens outer ring */}
    <Circle cx="40" cy="44" r="13" stroke={color} strokeWidth="3" strokeOpacity="0.9" />
    {/* Lens inner */}
    <Circle cx="40" cy="44" r="6" stroke={color} strokeWidth="2.5" strokeOpacity="0.5" />
    {/* Flash dot */}
    <Circle cx="60" cy="31" r="3" fill={color} fillOpacity="0.6" />
  </Svg>
);

export const OnboardBoltIcon: React.FC<IconProps> = ({ size = 80, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
    {/* Lightning bolt */}
    <Path
      d="M 46,8 L 22,46 L 38,46 L 34,72 L 58,34 L 42,34 Z"
      stroke={color} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round"
      fill={color} fillOpacity="0.18"
    />
  </Svg>
);
