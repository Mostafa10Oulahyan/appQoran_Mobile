import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Slider from '@react-native-community/slider';

interface CustomSliderProps {
  style?: StyleProp<ViewStyle>;
  minimumValue?: number;
  maximumValue?: number;
  value?: number;
  onSlidingComplete?: (value: number) => void;
  onValueChange?: (value: number) => void;
  minimumTrackTintColor?: string;
  maximumTrackTintColor?: string;
  thumbTintColor?: string;
}

export default function CustomSlider(props: CustomSliderProps) {
  return <Slider {...props} />;
}
