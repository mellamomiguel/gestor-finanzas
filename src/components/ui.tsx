import { Ionicons } from '@expo/vector-icons';
import { PropsWithChildren, ReactElement, ReactNode } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

import { formatMoney, formatSignedMoney } from '@/src/domain/money';
import { AppColors, radii, spacing, useAppColors } from '@/src/ui/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Screen({
  children,
  scroll = false,
  contentStyle,
}: PropsWithChildren<{ scroll?: boolean; contentStyle?: StyleProp<ViewStyle> }>): ReactElement {
  const colors = useAppColors();
  const body = scroll ? (
    <View style={[styles.scrollContent, contentStyle]}>{children}</View>
  ) : (
    <View style={[styles.body, contentStyle]}>{children}</View>
  );
  return <View style={[styles.screen, { backgroundColor: colors.background }]}>{body}</View>;
}

export function PageScroll({
  children,
  contentStyle,
}: PropsWithChildren<{ contentStyle?: StyleProp<ViewStyle> }>): ReactElement {
  const colors = useAppColors();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.flex}>
        <ScrollView contentContainerStyle={[styles.scrollContent, contentStyle]}>{children}</ScrollView>
      </View>
    </View>
  );
}

export function MoneyAmount({
  cents,
  signed = false,
  size = 'medium',
  color,
  weight = '700',
}: {
  cents: number;
  signed?: boolean;
  size?: 'small' | 'medium' | 'large' | 'hero';
  color?: string;
  weight?: '400' | '500' | '600' | '700';
}): ReactElement {
  const colors = useAppColors();
  const value = signed ? formatSignedMoney(cents) : formatMoney(cents);
  return (
    <Text
      style={{
        color: color ?? colors.ink,
        fontSize: size === 'hero' ? 40 : size === 'large' ? 28 : size === 'small' ? 15 : 20,
        lineHeight: size === 'hero' ? 46 : size === 'large' ? 34 : size === 'small' ? 20 : 26,
        fontWeight: weight,
        fontVariant: ['tabular-nums'],
      }}>
      {value}
    </Text>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}): ReactElement {
  const colors = useAppColors();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: colors.ink }]}>{title}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={[styles.sectionAction, { color: colors.primary }]}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  const colors = useAppColors();
  const palette = buttonPalette(colors, variant);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.background, borderColor: palette.border, opacity: disabled ? 0.45 : pressed ? 0.82 : 1 },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={18} color={palette.text} /> : null}
      <Text style={[styles.buttonText, { color: palette.text }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  variant = 'default',
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  variant?: 'default' | 'primary';
}): ReactElement {
  const colors = useAppColors();
  const background = variant === 'primary' ? colors.primary : colors.surface;
  const iconColor = variant === 'primary' ? colors.white : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: background, opacity: pressed ? 0.75 : 1 }]}> 
      <Ionicons name={icon} size={21} color={iconColor} />
    </Pressable>
  );
}

export function StatCard({
  label,
  cents,
  icon,
  tone = 'neutral',
  caption,
}: {
  label: string;
  cents: number;
  icon: IconName;
  tone?: 'neutral' | 'positive' | 'negative' | 'investment';
  caption?: string;
}): ReactElement {
  const colors = useAppColors();
  const palette = tonePalette(colors, tone);
  return (
    <View style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.statIcon, { backgroundColor: palette.soft }]}>
        <Ionicons name={icon} size={17} color={palette.main} />
      </View>
      <Text style={[styles.statLabel, { color: colors.inkMuted }]}>{label}</Text>
      <MoneyAmount cents={cents} size="small" color={palette.main} />
      {caption ? <Text style={[styles.statCaption, { color: colors.inkMuted }]}>{caption}</Text> : null}
    </View>
  );
}

export function FormField({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string }): ReactElement {
  const colors = useAppColors();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: colors.ink }]}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.inkMuted}
        {...props}
        style={[styles.input, { backgroundColor: colors.surface, borderColor: error ? colors.negative : colors.border, color: colors.ink }, props.style]}
      />
      {error ? <Text style={[styles.fieldError, { color: colors.negative }]}>{error}</Text> : null}
    </View>
  );
}

export function ChoiceChip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
}): ReactElement {
  const colors = useAppColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choiceChip,
        { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border, opacity: pressed ? 0.78 : 1 },
      ]}>
      {icon ? <Ionicons name={icon} size={16} color={selected ? colors.white : colors.inkMuted} /> : null}
      <Text style={[styles.choiceText, { color: selected ? colors.white : colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function EmptyState({ icon, title, message, action }: { icon: IconName; title: string; message: string; action?: ReactNode }): ReactElement {
  const colors = useAppColors();
  return (
    <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={25} color={colors.primary} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.ink }]}>{title}</Text>
      <Text style={[styles.emptyMessage, { color: colors.inkMuted }]}>{message}</Text>
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </View>
  );
}

export function AccountPill({ name, type, balanceCents }: { name: string; type: string; balanceCents: number }): ReactElement {
  const colors = useAppColors();
  return (
    <View style={[styles.accountPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.accountDot, { backgroundColor: type === 'savings' ? colors.accent : colors.primary }]} />
      <View style={styles.flex}>
        <Text style={[styles.accountPillName, { color: colors.ink }]} numberOfLines={1}>{name}</Text>
        <Text style={[styles.accountPillType, { color: colors.inkMuted }]}>{type === 'savings' ? 'Ahorro' : 'Disponible'}</Text>
      </View>
      <MoneyAmount cents={balanceCents} size="small" />
    </View>
  );
}

export function TransactionIcon({ type, direction }: { type: string; direction?: string | null }): ReactElement {
  const colors = useAppColors();
  const tone = type === 'expense' ? 'negative' : type === 'investment' ? 'investment' : type === 'transfer' ? 'neutral' : 'positive';
  const palette = tonePalette(colors, tone);
  const icon: IconName = type === 'expense'
    ? 'arrow-down-outline'
    : type === 'salary'
      ? 'briefcase-outline'
      : type === 'income'
        ? 'arrow-up-outline'
        : type === 'investment'
          ? direction === 'in' ? 'trending-up-outline' : 'trending-down-outline'
          : 'swap-horizontal-outline';
  return (
    <View style={[styles.transactionIcon, { backgroundColor: palette.soft }]}>
      <Ionicons name={icon} size={18} color={palette.main} />
    </View>
  );
}

export function TransactionRow({
  transaction,
  categoryName,
  accountName,
  destinationName,
  onPress,
}: {
  transaction: { type: string; direction?: string | null; amountCents: number; title: string | null; categoryId?: string | null; occurredOn: string };
  categoryName?: string;
  accountName?: string;
  destinationName?: string;
  onPress?: () => void;
}): ReactElement {
  const colors = useAppColors();
  const isPositive = transaction.type === 'income' || transaction.type === 'salary' || (transaction.type === 'investment' && transaction.direction === 'in');
  const amount = transaction.type === 'transfer' ? transaction.amountCents : isPositive ? transaction.amountCents : -transaction.amountCents;
  const tone = transaction.type === 'investment' ? colors.investment : isPositive ? colors.positive : transaction.type === 'transfer' ? colors.neutral : colors.negative;
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.transactionRow, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}>
      <TransactionIcon type={transaction.type} direction={transaction.direction} />
      <View style={styles.transactionInfo}>
        <Text style={[styles.transactionTitle, { color: colors.ink }]} numberOfLines={1}>
          {transaction.title || categoryName || 'Movimiento'}
        </Text>
        <Text style={[styles.transactionMeta, { color: colors.inkMuted }]} numberOfLines={1}>
          {transaction.type === 'transfer' ? `${accountName ?? 'Cuenta'} → ${destinationName ?? 'Cuenta'}` : [categoryName, accountName].filter(Boolean).join(' · ') || accountName || 'Sin cuenta'}
        </Text>
      </View>
      <View style={styles.transactionAmount}>
        <Text style={[styles.transactionValue, { color: tone }]}>{transaction.type === 'transfer' ? '↔ ' : amount > 0 ? '+' : '-'}{formatMoney(Math.abs(amount))}</Text>
        <Text style={[styles.transactionDate, { color: colors.inkMuted }]}>{transaction.occurredOn}</Text>
      </View>
    </Pressable>
  );
}

function buttonPalette(colors: AppColors, variant: 'primary' | 'secondary' | 'quiet' | 'danger') {
  if (variant === 'secondary') return { background: colors.surface, border: colors.border, text: colors.ink };
  if (variant === 'quiet') return { background: 'transparent', border: 'transparent', text: colors.primary };
  if (variant === 'danger') return { background: colors.negativeSoft, border: colors.negativeSoft, text: colors.negative };
  return { background: colors.primary, border: colors.primary, text: colors.white };
}

function tonePalette(colors: AppColors, tone: 'neutral' | 'positive' | 'negative' | 'investment') {
  if (tone === 'positive') return { main: colors.positive, soft: colors.positiveSoft };
  if (tone === 'negative') return { main: colors.negative, soft: colors.negativeSoft };
  if (tone === 'investment') return { main: colors.investment, soft: colors.investmentSoft };
  return { main: colors.neutral, soft: colors.surfaceMuted };
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  body: { flex: 1, paddingHorizontal: spacing.md },
  scrollContent: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 120 },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  sectionTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.2 },
  sectionAction: { fontSize: 14, fontWeight: '700' },
  button: { alignItems: 'center', borderRadius: radii.sm, borderWidth: 1, flexDirection: 'row', gap: 8, justifyContent: 'center', minHeight: 52, paddingHorizontal: spacing.lg },
  buttonText: { fontSize: 15, fontWeight: '700' },
  iconButton: { alignItems: 'center', borderRadius: radii.pill, height: 44, justifyContent: 'center', width: 44 },
  statCard: { borderRadius: radii.md, borderWidth: 1, flex: 1, minHeight: 126, padding: spacing.md },
  statIcon: { alignItems: 'center', borderRadius: radii.pill, height: 30, justifyContent: 'center', marginBottom: spacing.sm, width: 30 },
  statLabel: { fontSize: 13, fontWeight: '600', marginBottom: 3 },
  statCaption: { fontSize: 11, marginTop: 3 },
  fieldGroup: { marginBottom: spacing.md },
  fieldLabel: { fontSize: 13, fontWeight: '700', marginBottom: spacing.xs },
  input: { borderRadius: radii.sm, borderWidth: 1, fontSize: 16, minHeight: 50, paddingHorizontal: spacing.md, paddingVertical: 12 },
  fieldError: { fontSize: 12, marginTop: 4 },
  choiceChip: { alignItems: 'center', borderRadius: radii.pill, borderWidth: 1, flexDirection: 'row', gap: 6, marginRight: spacing.sm, minHeight: 40, paddingHorizontal: spacing.md },
  choiceText: { fontSize: 13, fontWeight: '700' },
  emptyState: { alignItems: 'center', borderRadius: radii.md, borderWidth: 1, padding: spacing.xl },
  emptyIcon: { alignItems: 'center', borderRadius: radii.pill, height: 52, justifyContent: 'center', marginBottom: spacing.md, width: 52 },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: spacing.xs, textAlign: 'center' },
  emptyMessage: { fontSize: 14, lineHeight: 21, maxWidth: 280, textAlign: 'center' },
  emptyAction: { marginTop: spacing.lg },
  accountPill: { alignItems: 'center', borderRadius: radii.sm, borderWidth: 1, flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm, minHeight: 64, paddingHorizontal: spacing.md },
  accountDot: { borderRadius: radii.pill, height: 9, width: 9 },
  accountPillName: { fontSize: 14, fontWeight: '700' },
  accountPillType: { fontSize: 12, marginTop: 2 },
  transactionIcon: { alignItems: 'center', borderRadius: radii.pill, height: 40, justifyContent: 'center', width: 40 },
  transactionRow: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', gap: spacing.sm, minHeight: 74, paddingVertical: spacing.sm },
  transactionInfo: { flex: 1, minWidth: 0 },
  transactionTitle: { fontSize: 14, fontWeight: '700' },
  transactionMeta: { fontSize: 12, marginTop: 4 },
  transactionAmount: { alignItems: 'flex-end', marginLeft: spacing.sm },
  transactionValue: { fontSize: 14, fontWeight: '700' },
  transactionDate: { fontSize: 11, marginTop: 4 },
});
