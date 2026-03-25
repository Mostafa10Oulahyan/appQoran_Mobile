import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';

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

export default function CustomSlider({
  style,
  minimumValue = 0,
  maximumValue = 1,
  value = 0,
  onSlidingComplete,
  onValueChange,
  minimumTrackTintColor = '#4CAF50',
  maximumTrackTintColor = 'rgba(255,255,255,0.2)',
  thumbTintColor = '#4CAF50',
}: CustomSliderProps) {
  const percentage =
    maximumValue > minimumValue
      ? ((value - minimumValue) / (maximumValue - minimumValue)) * 100
      : 0;

  const cssStyle = `
    .custom-slider {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 4px;
      border-radius: 2px;
      outline: none;
      cursor: pointer;
      background: linear-gradient(
        to right,
        ${minimumTrackTintColor} 0%,
        ${minimumTrackTintColor} ${percentage}%,
        ${maximumTrackTintColor} ${percentage}%,
        ${maximumTrackTintColor} 100%
      );
    }
    .custom-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: ${thumbTintColor};
      cursor: pointer;
    }
    .custom-slider::-moz-range-thumb {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: ${thumbTintColor};
      cursor: pointer;
      border: none;
    }
  `;

  return (
    <View style={[styles.container, style]}>
      {/* @ts-ignore - style tag is valid on web */}
      <style>{cssStyle}</style>
      {/* @ts-ignore - input is valid on web */}
      <input
        type="range"
        className="custom-slider"
        min={minimumValue}
        max={maximumValue}
        step={0.1}
        value={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          const val = parseFloat(e.target.value);
          onValueChange?.(val);
        }}
        onMouseUp={(e: React.MouseEvent<HTMLInputElement>) => {
          const val = parseFloat((e.target as HTMLInputElement).value);
          onSlidingComplete?.(val);
        }}
        onTouchEnd={(e: React.TouchEvent<HTMLInputElement>) => {
          const val = parseFloat((e.target as HTMLInputElement).value);
          onSlidingComplete?.(val);
        }}
        style={{
          width: '100%',
          margin: 0,
          padding: 0,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
  },
});
