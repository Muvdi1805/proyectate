import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { TextInput, TextInputProps } from 'react-native-paper';

import { colors } from '@/src/core/theme/colors';
import { spacing } from '@/src/core/theme/spacing';
import { typography } from '@/src/core/theme/typography';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export type InputVariant = 'outline' | 'outlined' | 'filled';

export interface InputProps extends Omit<TextInputProps, 'theme'> {
  label?: string;
  variant?: InputVariant;
  icon?: IconName;
  errorText?: string;
  helperText?: string;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

export function Input({
  label,
  variant = 'outline',
  icon,
  errorText,
  helperText,
  containerStyle,
  inputStyle,
  style,
  ...props
}: InputProps) {
  const isFilled = variant === 'filled';

  return (
    <View style={[styles.container, containerStyle]}>
      <TextInput
        mode={isFilled ? 'flat' : 'outlined'}
        label={label}
        style={[
          styles.input,
          isFilled ? styles.filledInput : styles.outlinedInput,
          style,
          inputStyle,
        ]}
        outlineColor={errorText ? colors.danger : colors.border}
        activeOutlineColor={errorText ? colors.danger : colors.primary}
        textColor={colors.text}
        error={Boolean(errorText)}
        left={
          icon ? (
            <TextInput.Icon
              icon={() => (
                <MaterialCommunityIcons
                  name={icon}
                  size={20}
                  color={errorText ? colors.danger : colors.primary}
                />
              )}
            />
          ) : undefined
        }
        {...props}
      />
      {errorText ? (
        <Text style={styles.errorText}>{errorText}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: spacing.xs,
  },
  input: {
    fontSize: typography.sizes.body,
  },
  outlinedInput: {
    backgroundColor: colors.inputFill,
  },
  filledInput: {
    backgroundColor: colors.chipBg,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xxs,
    marginLeft: spacing.xs,
    fontWeight: typography.weights.medium,
  },
  helperText: {
    color: colors.muted,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xxs,
    marginLeft: spacing.xs,
  },
});
