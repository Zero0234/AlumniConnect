import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii } from '../theme/colors';

export function BrandMark({ size = 42 }: { size?: number }) {
  return (
    <View style={[styles.brandMark, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.brandMarkText, { fontSize: size * 0.28 }]}>AC</Text>
      <View style={[styles.brandMarkDot, { width: size * 0.17, height: size * 0.17, borderRadius: size }]} />
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Pill({
  label,
  tone = 'blue',
}: {
  label: string;
  tone?: 'blue' | 'gold' | 'green' | 'red' | 'purple' | 'gray';
}) {
  const palette = {
    blue: [ '#E9F0FF', colors.navyMid ],
    gold: [ colors.goldSoft, '#8A6900' ],
    green: [ colors.greenSoft, colors.green ],
    red: [ colors.redSoft, colors.red ],
    purple: [ colors.purpleSoft, colors.purple ],
    gray: [ '#F0F2F5', colors.muted ],
  } as const;
  const selected = palette[tone];
  return (
    <View style={[styles.pill, { backgroundColor: selected[0] }]}>
      <Text style={[styles.pillText, { color: selected[1] }]}>{label}</Text>
    </View>
  );
}

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'gold';
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
}) {
  const variants = {
    primary: { backgroundColor: colors.navy, borderColor: colors.navy, text: '#FFFFFF' },
    secondary: { backgroundColor: '#EDF2FB', borderColor: '#EDF2FB', text: colors.navy },
    outline: { backgroundColor: 'transparent', borderColor: colors.line, text: colors.navy },
    gold: { backgroundColor: colors.gold, borderColor: colors.gold, text: colors.navyDeep },
  } as const;
  const v = variants[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: v.backgroundColor, borderColor: v.borderColor, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={v.text} /> : null}
      {!loading && icon ? <Ionicons name={icon} color={v.text} size={18} /> : null}
      {!loading ? <Text style={[styles.buttonText, { color: v.text }]}>{title}</Text> : null}
    </Pressable>
  );
}

export function AppInput({
  label,
  leftIcon,
  ...props
}: TextInputProps & { label?: string; leftIcon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={styles.inputWrap}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <View style={styles.inputShell}>
        {leftIcon ? <Ionicons name={leftIcon} size={18} color={colors.muted} style={{ marginRight: 10 }} /> : null}
        <TextInput
          placeholderTextColor="#9AA4B5"
          style={styles.input}
          autoCapitalize="none"
          {...props}
        />
      </View>
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  badge,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  badge?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={styles.iconButton} hitSlop={8}>
      <Ionicons name={icon} color={colors.navy} size={21} />
      {badge ? <View style={styles.iconBadge} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  brandMark: {
    backgroundColor: colors.navy,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  brandMarkText: { color: '#FFFFFF', fontWeight: '900', letterSpacing: -0.8 },
  brandMarkDot: { position: 'absolute', right: 2, bottom: 2, backgroundColor: colors.gold, borderWidth: 1.5, borderColor: colors.navy },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E9EDF3',
    shadowColor: '#172B4D',
    shadowOpacity: 0.045,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  sectionTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { color: colors.text, fontWeight: '800', fontSize: 17 },
  sectionAction: { color: colors.navyMid, fontSize: 12, fontWeight: '800' },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill },
  pillText: { fontSize: 10, fontWeight: '800' },
  button: {
    borderWidth: 1,
    borderRadius: 13,
    minHeight: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: { fontSize: 14, fontWeight: '800' },
  inputWrap: { gap: 7, marginBottom: 13 },
  inputLabel: { color: colors.text, fontWeight: '700', fontSize: 12 },
  inputShell: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    height: 49,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  input: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 0 },
  iconButton: {
    height: 40,
    width: 40,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconBadge: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold, position: 'absolute', top: 7, right: 8 },
});
