import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState, MoneyAmount, PageScroll, SectionHeader, StatCard, TransactionRow } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { calculateMoneyOverview, calculateSalaryCycle, summarizePeriod } from '@/src/domain/finance';
import { formatMoney } from '@/src/domain/money';
import { dueRecurringRules, upcomingRecurringRules } from '@/src/domain/recurring';
import { formatShortDate, monthKey, monthRange } from '@/src/utils/dates';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

export default function HomeScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const { accounts, categories, transactions, recurringRules, getAccountBalance, confirmRecurringRule, skipRecurringRule } = useFinance();
  const today = new Date();
  const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const overview = calculateMoneyOverview(accounts, transactions);
  const range = monthRange(monthKey(today));
  const monthSummary = summarizePeriod(transactions, range.from, range.to);
  const salaryCycle = calculateSalaryCycle(transactions, todayString);
  const dueRules = dueRecurringRules(recurringRules, todayString);
  const upcomingRules = upcomingRecurringRules(recurringRules, todayString, 30).slice(0, 3);
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));
  const recentTransactions = transactions.slice(0, 3);

  return (
    <PageScroll contentStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.inkMuted }]}>Tu resumen</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Hoy, {today.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}</Text>
        </View>
        <Pressable onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel="Abrir ajustes" style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="person-outline" size={20} color={colors.primary} />
        </Pressable>
      </View>

      <View style={[styles.totalCard, { backgroundColor: colors.primary }]}>
        <View style={styles.totalCardTop}>
          <Text style={styles.totalLabel}>TU DINERO</Text>
          <Ionicons name="eye-outline" size={19} color="rgba(255,255,255,0.75)" />
        </View>
        <MoneyAmount cents={overview.totalCents} size="hero" color={colors.white} />
        <Text style={styles.totalCaption}>{accounts.filter((account) => !account.isArchived).length === 1 ? 'En una cuenta' : `En ${accounts.filter((account) => !account.isArchived).length} cuentas`}</Text>
        {overview.hasNegativeBalance ? <Text style={styles.redText}>Estás en números rojos</Text> : null}
      </View>

      <View style={styles.statRow}>
        <Pressable style={styles.statPressable} onPress={() => router.push('/accounts')}>
          <StatCard label="Disponible" cents={overview.availableCents} icon="wallet-outline" tone={overview.availableCents < 0 ? 'negative' : 'neutral'} />
        </Pressable>
        <Pressable style={styles.statPressable} onPress={() => router.push('/accounts')}>
          <StatCard label="Ahorros" cents={overview.savingsCents} icon="lock-closed-outline" tone="positive" />
        </Pressable>
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel="Añadir movimiento" onPress={() => router.push('/add-transaction')} style={[styles.fab, { backgroundColor: colors.accent }]}>
        <Ionicons name="add" size={25} color={colors.ink} />
        <Text style={[styles.fabText, { color: colors.ink }]}>Movimiento</Text>
      </Pressable>

      {dueRules.length > 0 ? (
        <View style={[styles.dueCard, { backgroundColor: colors.accent, borderColor: colors.accent }]}>
          <View style={styles.dueHeader}>
            <View style={styles.dueIcon}><Ionicons name="time-outline" size={19} color={colors.ink} /></View>
            <View style={styles.flex}>
              <Text style={[styles.dueEyebrow, { color: colors.ink }]}>PENDIENTE DE CONFIRMAR</Text>
              <Text style={[styles.dueTitle, { color: colors.ink }]}>{dueRules[0].name}</Text>
            </View>
            <MoneyAmount cents={dueRules[0].amountCents} size="small" color={colors.ink} />
          </View>
          <Text style={[styles.dueMessage, { color: colors.ink }]}>¿Quieres registrar este gasto recurrente?</Text>
          <View style={styles.dueActions}>
            <Pressable onPress={() => confirmRecurringRule(dueRules[0])} style={[styles.dueButton, { backgroundColor: colors.ink }]}><Text style={styles.dueButtonText}>Confirmar</Text></Pressable>
            <Pressable onPress={() => skipRecurringRule(dueRules[0])} style={[styles.dueButton, { backgroundColor: 'rgba(24,35,48,0.12)' }]}><Text style={[styles.dueButtonText, { color: colors.ink }]}>Omitir</Text></Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title="Desde tu última nómina" />
        {salaryCycle ? (
          <View style={[styles.cycleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cycleDate, { color: colors.inkMuted }]}>Desde el {formatShortDate(salaryCycle.salaryDate)}</Text>
            <View style={styles.cycleGrid}>
              <MiniMetric label="Gastado" cents={salaryCycle.expenseCents} color={colors.negative} />
              <MiniMetric label="Invertido" cents={salaryCycle.investmentOutCents} color={colors.investment} />
              <MiniMetric label="Otros ingresos" cents={salaryCycle.otherIncomeCents} color={colors.positive} />
              <MiniMetric label="Balance ciclo" cents={salaryCycle.cashBalanceCents} color={salaryCycle.cashBalanceCents >= 0 ? colors.positive : colors.negative} signed />
            </View>
            {salaryCycle.salaryExpenseRate !== null ? <Text style={[styles.cycleFootnote, { color: colors.inkMuted }]}>{salaryCycle.salaryExpenseRate.toFixed(1).replace('.', ',')} % de la nómina gastado</Text> : null}
          </View>
        ) : (
          <View style={[styles.promptCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="briefcase-outline" size={22} color={colors.primary} />
            <View style={styles.flex}><Text style={[styles.promptTitle, { color: colors.ink }]}>Registra tu primera nómina</Text><Text style={[styles.promptText, { color: colors.inkMuted }]}>Así podrás ver tu ciclo de gasto.</Text></View>
            <Pressable onPress={() => router.push('/add-transaction?type=salary')}><Ionicons name="arrow-forward-circle-outline" size={26} color={colors.primary} /></Pressable>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader title="Este mes" action="Ver análisis" onAction={() => router.push('/analytics')} />
        <View style={[styles.monthCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <MiniMetric label="Ingresos" cents={monthSummary.incomeCents} color={colors.positive} signed />
          <MiniMetric label="Gastos" cents={-monthSummary.expenseCents} color={colors.negative} signed />
          <MiniMetric label="Inversión" cents={-monthSummary.investmentOutCents + monthSummary.investmentInCents} color={colors.investment} signed />
          <View style={[styles.balanceLine, { borderTopColor: colors.border }]}><Text style={[styles.balanceLabel, { color: colors.ink }]}>Balance</Text><MoneyAmount cents={monthSummary.cashBalanceCents} signed size="small" color={monthSummary.cashBalanceCents >= 0 ? colors.positive : colors.negative} /></View>
        </View>
      </View>

      {upcomingRules.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Próximamente" action="Ver todos" onAction={() => router.push('/recurring')} />
          <View style={[styles.upcomingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {upcomingRules.map((rule) => <View key={rule.id} style={[styles.upcomingRow, { borderBottomColor: colors.border }]}><View style={[styles.upcomingDot, { backgroundColor: colors.accent }]} /><Text style={[styles.upcomingName, { color: colors.ink }]} numberOfLines={1}>{rule.name}</Text><Text style={[styles.upcomingDate, { color: colors.inkMuted }]}>{formatShortDate(rule.nextDueDate)}</Text><MoneyAmount cents={rule.amountCents} size="small" /></View>)}
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title="Últimos movimientos" action="Ver todos" onAction={() => router.push('/transactions')} />
        {recentTransactions.length > 0 ? (
          <View style={[styles.transactionsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {recentTransactions.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} categoryName={transaction.categoryId ? categoryNames.get(transaction.categoryId) : undefined} accountName={transaction.accountId ? accountNames.get(transaction.accountId) : undefined} destinationName={transaction.destinationAccountId ? accountNames.get(transaction.destinationAccountId) : undefined} onPress={() => router.push(`/transaction/${transaction.id}`)} />)}
          </View>
        ) : (
          <EmptyState icon="journal-outline" title="Aún no hay movimientos" message="Añade tu primer gasto, ingreso o nómina para empezar a entender tus números." action={<PrimaryQuickAction onPress={() => router.push('/add-transaction')} />} />
        )}
      </View>

    </PageScroll>
  );
}

function MiniMetric({ label, cents, color, signed = false }: { label: string; cents: number; color: string; signed?: boolean }) {
  return <View style={styles.miniMetric}><Text style={styles.miniMetricLabel}>{label}</Text><MoneyAmount cents={cents} signed={signed} size="small" color={color} /></View>;
}

function PrimaryQuickAction({ onPress }: { onPress: () => void }) {
  const colors = useAppColors();
  return <Pressable onPress={onPress} style={[styles.quickAction, { backgroundColor: colors.primary }]}><Ionicons name="add" size={16} color={colors.white} /><Text style={styles.quickActionText}>Añadir movimiento</Text></Pressable>;
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.lg },
  greeting: { fontSize: 13, fontWeight: '600', marginBottom: 3 },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  avatar: { alignItems: 'center', borderRadius: radii.pill, height: 44, justifyContent: 'center', width: 44 },
  totalCard: { borderRadius: radii.lg, marginBottom: spacing.md, minHeight: 180, overflow: 'hidden', padding: spacing.lg },
  totalCardTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  totalLabel: { color: 'rgba(255,255,255,0.72)', fontSize: 11, fontWeight: '800', letterSpacing: 1.6 },
  totalCaption: { color: 'rgba(255,255,255,0.72)', fontSize: 13, marginTop: spacing.xs },
  redText: { color: '#FFD5CC', fontSize: 12, fontWeight: '700', marginTop: spacing.sm },
  statRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  statPressable: { flex: 1 },
  section: { marginBottom: spacing.lg },
  cycleCard: { borderRadius: radii.md, borderWidth: 1, padding: spacing.md },
  cycleDate: { fontSize: 12, marginBottom: spacing.md },
  cycleGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  miniMetric: { flex: 1, minWidth: '48%' },
  miniMetricLabel: { color: '#68727C', fontSize: 12, marginBottom: 4 },
  cycleFootnote: { fontSize: 12, marginTop: spacing.md },
  promptCard: { alignItems: 'center', borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: spacing.sm, padding: spacing.md },
  promptTitle: { fontSize: 14, fontWeight: '700' },
  promptText: { fontSize: 12, marginTop: 4 },
  monthCard: { borderRadius: radii.md, borderWidth: 1, padding: spacing.md },
  balanceLine: { alignItems: 'center', borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md, paddingTop: spacing.md },
  balanceLabel: { fontSize: 14, fontWeight: '700' },
  balanceLabelText: { fontSize: 14, fontWeight: '700' },
  upcomingCard: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  upcomingRow: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', gap: spacing.sm, minHeight: 54 },
  upcomingDot: { borderRadius: 5, height: 8, width: 8 },
  upcomingName: { flex: 1, fontSize: 14, fontWeight: '600' },
  upcomingDate: { fontSize: 12 },
  transactionsCard: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  flex: { flex: 1 },
  quickAction: { alignItems: 'center', borderRadius: radii.sm, flexDirection: 'row', gap: 7, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  quickActionText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  dueCard: { borderRadius: radii.md, borderWidth: 1, marginBottom: spacing.lg, padding: spacing.md },
  dueHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  dueIcon: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.32)', borderRadius: 11, height: 38, justifyContent: 'center', width: 38 },
  dueEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  dueTitle: { fontSize: 16, fontWeight: '800', marginTop: 3 },
  dueMessage: { fontSize: 13, marginTop: spacing.md },
  dueActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  dueButton: { alignItems: 'center', borderRadius: radii.sm, minHeight: 40, justifyContent: 'center', paddingHorizontal: spacing.md },
  dueButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  fab: { alignItems: 'center', alignSelf: 'center', borderRadius: radii.pill, elevation: 4, flexDirection: 'row', gap: 5, marginBottom: spacing.lg, paddingHorizontal: spacing.md, paddingVertical: 13, shadowColor: '#000', shadowOffset: { height: 4, width: 0 }, shadowOpacity: 0.14, shadowRadius: 8 },
  fabText: { fontSize: 14, fontWeight: '800' },
});
