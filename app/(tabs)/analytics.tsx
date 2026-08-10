import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChoiceChip, EmptyState, MoneyAmount, PageScroll, SectionHeader, StatCard } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import {
  calculateCategoryBreakdown,
  calculateMonthComparison,
  calculateMonthRates,
  calculateMonthlySummaries,
  calculateSalaryCycle,
  calculateTopExpenses,
  summarizePeriod,
} from '@/src/domain/finance';
import { formatMoney } from '@/src/domain/money';
import { formatLocalDate, formatMonthLabel, monthKey, monthRange } from '@/src/utils/dates';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

type AnalysisTab = 'summary' | 'cycle' | 'expenses' | 'investments' | 'year';
type ChartMetric = 'expenseCents' | 'incomeCents' | 'savingsGeneratedCents';

const tabs: { value: AnalysisTab; label: string }[] = [
  { value: 'summary', label: 'Resumen' },
  { value: 'cycle', label: 'Nómina' },
  { value: 'expenses', label: 'Gastos' },
  { value: 'investments', label: 'Inversiones' },
  { value: 'year', label: 'Año' },
];

export default function AnalyticsScreen() {
  const colors = useAppColors();
  const { transactions, categories, recurringRules } = useFinance();
  const [tab, setTab] = useState<AnalysisTab>('summary');
  const [selectedMonth, setSelectedMonth] = useState(monthKey());
  const [chartMetric, setChartMetric] = useState<ChartMetric>('expenseCents');
  const range = monthRange(selectedMonth);
  const summary = summarizePeriod(transactions, range.from, range.to);
  const comparison = calculateMonthComparison(transactions, selectedMonth);

  return (
    <PageScroll contentStyle={styles.content}>
      <View style={styles.header}><Text style={[styles.eyebrow, { color: colors.inkMuted }]}>LECTURA DEL DINERO</Text><Text style={[styles.title, { color: colors.ink }]}>Análisis</Text></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>{tabs.map((item) => <ChoiceChip key={item.value} label={item.label} selected={tab === item.value} onPress={() => setTab(item.value)} />)}</ScrollView>
      <MonthSelector month={selectedMonth} onPrevious={() => setSelectedMonth(shiftMonth(selectedMonth, -1))} onNext={() => setSelectedMonth(shiftMonth(selectedMonth, 1))} />

      {tab === 'summary' ? <SummaryTab summary={summary} comparison={comparison} monthly={calculateMonthlySummaries(transactions, selectedMonth, 6)} chartMetric={chartMetric} onMetricChange={setChartMetric} /> : null}
      {tab === 'cycle' ? <CycleTab transactions={transactions} /> : null}
      {tab === 'expenses' ? <ExpensesTab transactions={transactions} categories={categories} rules={recurringRules} from={range.from} to={range.to} /> : null}
      {tab === 'investments' ? <InvestmentsTab transactions={transactions} selectedMonth={selectedMonth} /> : null}
      {tab === 'year' ? <YearTab transactions={transactions} year={selectedMonth.slice(0, 4)} /> : null}
    </PageScroll>
  );
}

function SummaryTab({ summary, comparison, monthly, chartMetric, onMetricChange }: { summary: ReturnType<typeof summarizePeriod>; comparison: Record<string, number | null>; monthly: ReturnType<typeof calculateMonthlySummaries>; chartMetric: ChartMetric; onMetricChange: (metric: ChartMetric) => void }) {
  const colors = useAppColors();
  const rates = calculateMonthRates(summary);
  return (
    <>
      <View style={styles.statsGrid}>
        <StatCard label="Ingresos" cents={summary.incomeCents} icon="arrow-up-outline" tone="positive" />
        <StatCard label="Gastos" cents={summary.expenseCents} icon="arrow-down-outline" tone="negative" />
        <StatCard label="Ahorro generado" cents={summary.savingsGeneratedCents} icon="leaf-outline" tone="positive" />
        <StatCard label="Balance de caja" cents={summary.cashBalanceCents} icon="pulse-outline" tone={summary.cashBalanceCents >= 0 ? 'positive' : 'negative'} />
      </View>
      <View style={[styles.ratesCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <RateRow label="Tasa de gasto" value={rates.expenseRate} tone="negative" />
        <RateRow label="Tasa de ahorro" value={rates.savingsRate} tone="positive" />
        <RateRow label="Tasa de inversión" value={rates.investmentRate} tone="investment" />
      </View>
      <View style={styles.section}><SectionHeader title="Comparado con el mes anterior" />
        <View style={[styles.comparisonCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ComparisonLine label="Ingresos" value={comparison.incomeCents} />
          <ComparisonLine label="Gastos" value={comparison.expenseCents} inverse />
          <ComparisonLine label="Ahorro generado" value={comparison.savingsGeneratedCents} />
          <ComparisonLine label="Balance" value={comparison.cashBalanceCents} />
        </View>
      </View>
      <View style={styles.section}><SectionHeader title="Evolución" /><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chartFilters}><ChoiceChip label="Gastos" selected={chartMetric === 'expenseCents'} onPress={() => onMetricChange('expenseCents')} /><ChoiceChip label="Ingresos" selected={chartMetric === 'incomeCents'} onPress={() => onMetricChange('incomeCents')} /><ChoiceChip label="Ahorro" selected={chartMetric === 'savingsGeneratedCents'} onPress={() => onMetricChange('savingsGeneratedCents')} /></ScrollView><BarChart summaries={monthly} metric={chartMetric} /></View>
    </>
  );
}

function CycleTab({ transactions }: { transactions: ReturnType<typeof useFinance>['transactions'] }) {
  const colors = useAppColors();
  const cycle = calculateSalaryCycle(transactions, formatLocalDate());
  if (!cycle) return <EmptyState icon="briefcase-outline" title="Aún no hay nóminas" message="Registra una nómina para empezar a medir tu ciclo de gasto." />;
  return <View style={[styles.cycleAnalysis, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.cardKicker, { color: colors.inkMuted }]}>DESDE EL {cycle.salaryDate}</Text><Text style={[styles.cycleHeading, { color: colors.ink }]}>Desde que cobraste</Text><CycleLine label="Nómina" cents={cycle.salaryAmountCents} color={colors.positive} /><CycleLine label="Otros ingresos" cents={cycle.otherIncomeCents} color={colors.positive} /><CycleLine label="Gastado" cents={-cycle.expenseCents} color={colors.negative} signed /><CycleLine label="Invertido" cents={-cycle.investmentOutCents} color={colors.investment} signed /><View style={[styles.totalLine, { borderTopColor: colors.border }]}><Text style={[styles.totalLineLabel, { color: colors.ink }]}>Balance de caja</Text><MoneyAmount cents={cycle.cashBalanceCents} signed size="medium" color={cycle.cashBalanceCents >= 0 ? colors.positive : colors.negative} /></View><View style={styles.cycleFacts}><Fact label="Días" value={String(cycle.daysElapsed)} /><Fact label="Media diaria" value={formatMoney(cycle.averageDailyExpenseCents)} /><Fact label="Nómina gastada" value={cycle.salaryExpenseRate === null ? 'Sin datos' : `${cycle.salaryExpenseRate.toFixed(1).replace('.', ',')} %`} /></View></View>;
}

function ExpensesTab({ transactions, categories, rules, from, to }: { transactions: ReturnType<typeof useFinance>['transactions']; categories: ReturnType<typeof useFinance>['categories']; rules: ReturnType<typeof useFinance>['recurringRules']; from: string; to: string }) {
  const colors = useAppColors();
  const breakdown = calculateCategoryBreakdown(transactions, categories, from, to);
  const top = calculateTopExpenses(transactions, from, to);
  const fixed = transactions.filter((transaction) => transaction.type === 'expense' && transaction.recurringRuleId && transaction.occurredOn >= from && transaction.occurredOn <= to).reduce((sum, transaction) => sum + transaction.amountCents, 0);
  const variable = (breakdown.reduce((sum, category) => sum + category.amountCents, 0) - fixed);
  if (breakdown.length === 0) return <EmptyState icon="pie-chart-outline" title="Aún no hay gastos" message="Registra algunos gastos para ver dónde se va tu dinero." />;
  return <>
    <View style={styles.statsGrid}><StatCard label="Gasto fijo" cents={fixed} icon="repeat-outline" tone="neutral" /><StatCard label="Gasto variable" cents={variable} icon="shuffle-outline" tone="negative" /></View>
    <View style={styles.section}><SectionHeader title="Por categoría" /><View style={[styles.breakdownCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{breakdown.map((category) => <View key={category.categoryId ?? 'none'} style={styles.breakdownRow}><View style={styles.breakdownTop}><Text style={[styles.breakdownName, { color: colors.ink }]}>{category.categoryName}</Text><MoneyAmount cents={category.amountCents} size="small" /></View><View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}><View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${Math.max(4, category.percentage)}%` }]} /></View><Text style={[styles.breakdownMeta, { color: colors.inkMuted }]}>{category.percentage.toFixed(0)} % · {category.transactionCount} movimientos · {formatMoney(category.averageTicketCents)} de media</Text></View>)}</View></View>
    <View style={styles.section}><SectionHeader title="Mayores gastos" /><View style={[styles.topCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{top.map((transaction, index) => <View key={transaction.id} style={[styles.topRow, { borderBottomColor: colors.border }]}><Text style={[styles.rank, { color: colors.accent }]}>{index + 1}</Text><Text style={[styles.topName, { color: colors.ink }]} numberOfLines={1}>{transaction.title || 'Gasto'}</Text><MoneyAmount cents={transaction.amountCents} size="small" color={colors.negative} /></View>)}</View></View>
    <Text style={[styles.disclaimer, { color: colors.inkMuted }]}>{rules.length > 0 ? 'Los gastos creados desde un recurrente se consideran fijos.' : 'Añade gastos recurrentes para distinguir gasto fijo y variable.'}</Text>
  </>;
}

function InvestmentsTab({ transactions, selectedMonth }: { transactions: ReturnType<typeof useFinance>['transactions']; selectedMonth: string }) {
  const colors = useAppColors();
  const year = selectedMonth.slice(0, 4);
  const month = monthRange(selectedMonth);
  const monthSummary = summarizePeriod(transactions, month.from, month.to);
  const yearSummary = summarizePeriod(transactions, `${year}-01-01`, `${year}-12-31`);
  const historical = summarizePeriod(transactions, '0000-01-01', '9999-12-31');
  return <><View style={styles.statsGrid}><StatCard label="Invertido este mes" cents={monthSummary.investmentOutCents} icon="trending-down-outline" tone="investment" /><StatCard label="Invertido este año" cents={yearSummary.investmentOutCents} icon="calendar-outline" tone="investment" /><StatCard label="Recuperado este mes" cents={monthSummary.investmentInCents} icon="trending-up-outline" tone="positive" /><StatCard label="Flujo neto" cents={monthSummary.investmentInCents - monthSummary.investmentOutCents} icon="swap-vertical-outline" tone={monthSummary.investmentInCents - monthSummary.investmentOutCents >= 0 ? 'positive' : 'investment'} /></View><View style={[styles.investmentNote, { backgroundColor: colors.investmentSoft }]}><Ionicons name="information-circle-outline" size={20} color={colors.investment} /><Text style={[styles.investmentNoteText, { color: colors.ink }]}>Aquí ves flujos de dinero, no la rentabilidad ni el valor actual de tus activos.</Text></View><View style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><InfoStat label="Invertido histórico" cents={historical.investmentOutCents} /><InfoStat label="Recuperado histórico" cents={historical.investmentInCents} /></View></>;
}

function YearTab({ transactions, year }: { transactions: ReturnType<typeof useFinance>['transactions']; year: string }) {
  const colors = useAppColors();
  const summary = summarizePeriod(transactions, `${year}-01-01`, `${year}-12-31`);
  const monthly = calculateMonthlySummaries(transactions, `${year}-12`, 12);
  const monthsWithData = monthly.filter((month) => month.incomeCents || month.expenseCents || month.investmentOutCents);
  if (monthsWithData.length === 0) return <EmptyState icon="calendar-outline" title={`Aún no hay datos de ${year}`} message="Cuando registres movimientos, aquí verás el resumen anual." />;
  return <><View style={styles.statsGrid}><StatCard label="Ingresos totales" cents={summary.incomeCents} icon="arrow-up-outline" tone="positive" /><StatCard label="Gastos" cents={summary.expenseCents} icon="arrow-down-outline" tone="negative" /><StatCard label="Ahorro generado" cents={summary.savingsGeneratedCents} icon="leaf-outline" tone="positive" /><StatCard label="Inversiones" cents={summary.investmentOutCents} icon="trending-up-outline" tone="investment" /></View><SectionHeader title="Por mes" /><View style={[styles.yearCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{monthsWithData.map((month) => <View key={month.month} style={[styles.yearRow, { borderBottomColor: colors.border }]}><Text style={[styles.yearMonth, { color: colors.ink }]}>{month.label}</Text><Text style={[styles.yearValue, { color: colors.negative }]}>-{formatMoney(month.expenseCents)}</Text><Text style={[styles.yearValue, { color: colors.positive }]}>+{formatMoney(month.incomeCents)}</Text></View>)}</View></>;
}

function MonthSelector({ month, onPrevious, onNext }: { month: string; onPrevious: () => void; onNext: () => void }) {
  const colors = useAppColors();
  return <View style={[styles.monthSelector, { backgroundColor: colors.surface, borderColor: colors.border }]}><Pressable onPress={onPrevious} accessibilityLabel="Mes anterior"><Ionicons name="chevron-back" size={20} color={colors.ink} /></Pressable><Text style={[styles.monthText, { color: colors.ink }]}>{formatMonthLabel(month)}</Text><Pressable onPress={onNext} accessibilityLabel="Mes siguiente"><Ionicons name="chevron-forward" size={20} color={colors.ink} /></Pressable></View>;
}

function BarChart({ summaries, metric }: { summaries: ReturnType<typeof calculateMonthlySummaries>; metric: ChartMetric }) {
  const colors = useAppColors();
  const max = Math.max(...summaries.map((summary) => Math.abs(summary[metric])), 1);
  return <View style={[styles.chart, { backgroundColor: colors.surface, borderColor: colors.border }]}>{summaries.map((summary) => { const amount = Math.abs(summary[metric]); const height = Math.max(amount > 0 ? 5 : 2, (amount / max) * 125); return <View key={summary.month} style={styles.barColumn}><View style={styles.barTrack}><View style={[styles.bar, { backgroundColor: metric === 'expenseCents' ? colors.negative : metric === 'incomeCents' ? colors.positive : colors.accent, height }]} /></View><Text style={[styles.barLabel, { color: colors.inkMuted }]}>{summary.month.slice(5)}</Text></View>; })}</View>;
}

function RateRow({ label, value, tone }: { label: string; value: number | null; tone: 'positive' | 'negative' | 'investment' }) {
  const colors = useAppColors();
  const color = tone === 'positive' ? colors.positive : tone === 'negative' ? colors.negative : colors.investment;
  return <View style={[styles.rateRow, { borderBottomColor: colors.border }]}><Text style={[styles.rateLabel, { color: colors.ink }]}>{label}</Text><Text style={[styles.rateValue, { color }]}>{value === null ? 'Sin datos' : `${value.toFixed(0)} %`}</Text></View>;
}

function ComparisonLine({ label, value, inverse = false }: { label: string; value: number | null; inverse?: boolean }) {
  const colors = useAppColors();
  if (value === null) return <View style={styles.comparisonLine}><Text style={[styles.comparisonLabel, { color: colors.ink }]}>{label}</Text><Text style={[styles.comparisonValue, { color: colors.inkMuted }]}>Sin datos suficientes</Text></View>;
  const improved = inverse ? value < 0 : value > 0;
  return <View style={styles.comparisonLine}><Text style={[styles.comparisonLabel, { color: colors.ink }]}>{label}</Text><Text style={[styles.comparisonValue, { color: improved ? colors.positive : colors.negative }]}>{value >= 0 ? '+' : ''}{value.toFixed(1).replace('.', ',')} %</Text></View>;
}

function CycleLine({ label, cents, color, signed = false }: { label: string; cents: number; color: string; signed?: boolean }) { return <View style={styles.cycleLine}><Text style={styles.cycleLineLabel}>{label}</Text><MoneyAmount cents={cents} signed={signed} size="medium" color={color} /></View>; }
function Fact({ label, value }: { label: string; value: string }) { const colors = useAppColors(); return <View style={styles.fact}><Text style={[styles.factLabel, { color: colors.inkMuted }]}>{label}</Text><Text style={[styles.factValue, { color: colors.ink }]}>{value}</Text></View>; }
function InfoStat({ label, cents }: { label: string; cents: number }) { const colors = useAppColors(); return <View style={styles.infoStat}><Text style={[styles.infoStatLabel, { color: colors.inkMuted }]}>{label}</Text><MoneyAmount cents={cents} size="medium" color={colors.ink} /></View>; }

function shiftMonth(month: string, amount: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(year, monthNumber - 1 + amount, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg },
  header: { marginBottom: spacing.lg },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 4 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  tabsRow: { paddingBottom: spacing.md },
  monthSelector: { alignItems: 'center', borderRadius: radii.sm, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.lg, minHeight: 48, paddingHorizontal: spacing.sm },
  monthText: { fontSize: 14, fontWeight: '700' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  ratesCard: { borderRadius: radii.md, borderWidth: 1, marginBottom: spacing.lg, paddingHorizontal: spacing.md },
  rateRow: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 50 },
  rateLabel: { fontSize: 14 },
  rateValue: { fontSize: 15, fontWeight: '800' },
  section: { marginBottom: spacing.lg },
  comparisonCard: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  comparisonLine: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 48 },
  comparisonLabel: { fontSize: 14 },
  comparisonValue: { fontSize: 13, fontWeight: '700' },
  chartFilters: { paddingBottom: spacing.sm },
  chart: { alignItems: 'flex-end', borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', height: 180, justifyContent: 'space-around', paddingHorizontal: spacing.sm, paddingTop: spacing.md },
  barColumn: { alignItems: 'center', flex: 1, height: 150, justifyContent: 'flex-end' },
  barTrack: { alignItems: 'center', height: 125, justifyContent: 'flex-end', width: 22 },
  bar: { borderRadius: 6, minHeight: 2, width: 13 },
  barLabel: { fontSize: 10, marginTop: spacing.xs },
  cycleAnalysis: { borderRadius: radii.md, borderWidth: 1, padding: spacing.lg },
  cardKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1.3 },
  cycleHeading: { fontSize: 24, fontWeight: '800', marginBottom: spacing.lg, marginTop: spacing.xs },
  cycleLine: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md },
  cycleLineLabel: { color: '#68727C', fontSize: 14 },
  totalLine: { alignItems: 'center', borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm, paddingTop: spacing.md },
  totalLineLabel: { fontSize: 15, fontWeight: '800' },
  cycleFacts: { borderTopColor: '#E2E1DB', borderTopWidth: 1, flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg, paddingTop: spacing.md },
  fact: { flex: 1 },
  factLabel: { fontSize: 11, marginBottom: 4 },
  factValue: { fontSize: 13, fontWeight: '700' },
  breakdownCard: { borderRadius: radii.md, borderWidth: 1, padding: spacing.md },
  breakdownRow: { marginBottom: spacing.md },
  breakdownTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  breakdownName: { flex: 1, fontSize: 14, fontWeight: '700' },
  progressTrack: { borderRadius: 5, height: 7, marginTop: spacing.sm, overflow: 'hidden' },
  progressFill: { borderRadius: 5, height: 7 },
  breakdownMeta: { fontSize: 11, marginTop: 5 },
  topCard: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  topRow: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', gap: spacing.sm, minHeight: 54 },
  rank: { fontSize: 17, fontWeight: '800', width: 22 },
  topName: { flex: 1, fontSize: 14, fontWeight: '600' },
  disclaimer: { fontSize: 12, lineHeight: 18, marginBottom: spacing.lg },
  investmentNote: { alignItems: 'center', borderRadius: radii.sm, flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg, padding: spacing.md },
  investmentNoteText: { flex: 1, fontSize: 13, lineHeight: 19 },
  historyCard: { borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: spacing.md, padding: spacing.md },
  infoStat: { flex: 1 },
  infoStatLabel: { fontSize: 12, marginBottom: spacing.xs },
  yearCard: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  yearRow: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', gap: spacing.sm, minHeight: 52 },
  yearMonth: { flex: 1, fontSize: 13, fontWeight: '600' },
  yearValue: { fontSize: 12, fontWeight: '700' },
});
