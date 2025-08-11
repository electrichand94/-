import React from 'react';
import { StyleSheet, TouchableOpacity, Text, ActivityIndicator, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { theme } from '../theme';

interface JDButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'solid' | 'outline';
  size?: 'small' | 'medium' | 'large';
  customStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  loading?: boolean;
  disabled?: boolean;
}

export const JDButton: React.FC<JDButtonProps> = ({
  title,
  onPress,
  variant = 'solid',
  size = 'medium',
  customStyle,
  textStyle,
  loading = false,
  disabled = false,
}) => {
  // 计算按钮容器样式
  const buttonStyle = [
    styles.button,
    variant === 'solid' ? styles.solidButton : styles.outlineButton,
    size === 'small' ? styles.smallButton : size === 'large' ? styles.largeButton : {},
    disabled ? (variant === 'solid' ? styles.disabledSolidButton : styles.disabledOutlineButton) : {},
    customStyle,
  ];

  // 计算文本样式
  const buttonTextStyle = [
    styles.buttonText,
    variant === 'solid' ? styles.solidButtonText : styles.outlineButtonText,
    size === 'small' ? styles.smallButtonText : size === 'large' ? styles.largeButtonText : {},
    disabled ? styles.disabledButtonText : {},
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={loading || disabled}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'solid' ? '#FFFFFF' : theme.colors.primary}
        />
      ) : (
        <Text style={buttonTextStyle}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
  },
  solidButton: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
    borderWidth: 1,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderColor: theme.colors.primary,
    borderWidth: 1,
  },
  smallButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  largeButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  disabledSolidButton: {
    backgroundColor: '#CCCCCC',
    borderColor: '#CCCCCC',
  },
  disabledOutlineButton: {
    borderColor: '#CCCCCC',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  solidButtonText: {
    color: '#FFFFFF',
  },
  outlineButtonText: {
    color: theme.colors.primary,
  },
  smallButtonText: {
    fontSize: 14,
  },
  largeButtonText: {
    fontSize: 18,
  },
  disabledButtonText: {
    color: '#888888',
  },
});

export default JDButton; 