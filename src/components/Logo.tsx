import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';

// Official uBIQ logo (white + purple), exported from ubiqautomation.com for dark backgrounds.
const SOURCE = require('../../assets/brand/ubiq-logo.png');
const RATIO = 271 / 90;

export function Logo({ height = 28, style }: { height?: number; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={SOURCE}
      style={[{ height, width: height * RATIO }, style]}
      resizeMode="contain"
      accessibilityLabel="uBIQ"
      accessibilityRole="image"
    />
  );
}
