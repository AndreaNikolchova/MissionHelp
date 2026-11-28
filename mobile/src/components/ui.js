import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';

export function Screen({ children, style, edges = ['top', 'left', 'right'], scroll = false, contentStyle }) {
  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[{ paddingBottom: 40, flexGrow: 1 }, contentStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    children
  );

  return (
    <SafeAreaView style={[styles.screen, style]} edges={edges}>
      {body}
    </SafeAreaView>
  );
}

export function Title({ children, style }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}

export function Subtitle({ children, style }) {
  return <Text style={[styles.subtitle, style]}>{children}</Text>;
}

export function Muted({ children, style }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
  textStyle,
}) {
  const v = variants[variant] || variants.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: v.bg,
          borderColor: v.border || v.bg,
          opacity: disabled || loading ? 0.55 : pressed ? 0.88 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <Text style={[styles.btnText, { color: v.fg }, textStyle]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Input({ label, error, style, ...props }) {
  return (
    <View style={styles.field}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Badge({ label, color = colors.blue }) {
  return (
    <View style={[styles.badge, { borderColor: color, backgroundColor: `${color}14` }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function AlertBox({ children, type = 'info' }) {
  const bg = type === 'error' ? '#fee2e2' : type === 'success' ? '#dcfce7' : colors.tint;
  const fg = type === 'error' ? colors.red : type === 'success' ? colors.green : colors.blue;
  return (
    <View style={[styles.alert, { backgroundColor: bg }]}>
      <Text style={{ color: fg, fontWeight: '600', lineHeight: 20 }}>{children}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress, style }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive, style]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function useTabBottomPad(extra = 16) {
  const insets = useSafeAreaInsets();
  return 64 + insets.bottom + extra;
}

const variants = {
  primary: { bg: colors.blue, fg: '#fff', border: colors.blue },
  accent: { bg: colors.accent, fg: '#fff', border: colors.accent },
  ghost: { bg: '#fff', fg: colors.blue, border: colors.border },
  light: { bg: 'rgba(255,255,255,0.16)', fg: '#fff', border: 'rgba(255,255,255,0.35)' },
  danger: { bg: colors.red, fg: '#fff', border: colors.red },
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.md,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.blue,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: colors.muted,
    marginBottom: spacing.md,
    lineHeight: 22,
  },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  btn: {
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  btnText: { fontWeight: '700', fontSize: 15 },
  field: { marginBottom: spacing.md },
  label: { fontWeight: '700', color: colors.blue, marginBottom: 6, fontSize: 14 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  inputError: { borderColor: colors.red },
  error: { color: colors.red, marginTop: 6, fontWeight: '600', fontSize: 13 },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  alert: { borderRadius: 12, padding: 12, marginBottom: spacing.md },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { color: colors.blue, fontWeight: '700', fontSize: 13 },
  chipTextActive: { color: '#fff' },
});
