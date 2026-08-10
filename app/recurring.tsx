import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChoiceChip, FormField, MoneyAmount, PrimaryButton } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { formatMoney, parseMoneyInput } from '@/src/domain/money';
import { frequencyLabel, recurringMonthlyEquivalent } from '@/src/domain/recurring';
import { Frequency } from '@/src/types/finance';
import { formatLocalDate, formatShortDate } from '@/src/utils/dates';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

const frequencyOptions: { value: Frequency; label: string }[] = [
  { value: 'weekly', label: 'Semanal' },
  { value: 'monthly', label: 'Mensual' },
  { value: 'every_n_months', label: 'Cada X meses' },
  { value: 'yearly', label: 'Anual' },
];

export default function RecurringScreen() {
  const colors = useAppColors();
  const { recurringRules, accounts, categories, addRecurringRule, updateRecurringRule, toggleRecurringRule, deleteRecurringRule } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState(accounts.find((account) => !account.isArchived)?.id ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(categories.find((category) => !category.isArchived)?.id ?? null);
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [intervalValue, setIntervalValue] = useState('2');
  const [nextDueDate, setNextDueDate] = useState(formatLocalDate());
  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const activeCategories = categories.filter((category) => !category.isArchived);
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  const save = (): void => {
    const parsed = parseMoneyInput(amount);
    const interval = Math.max(1, Number.parseInt(intervalValue, 10) || 1);
    if (!name.trim() || parsed === null || !accountId || !nextDueDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Revisa los datos', 'Completa nombre, cantidad, cuenta y fecha.');
      return;
    }
    const draft = { name: name.trim(), amountCents: parsed, accountId, categoryId, frequency, intervalValue: frequency === 'every_n_months' ? interval : 1, startDate: nextDueDate, nextDueDate, note: null } as const;
    if (editingId) updateRecurringRule(editingId, draft);
    else addRecurringRule(draft);
    setName(''); setAmount(''); setFrequency('monthly'); setIntervalValue('2'); setNextDueDate(formatLocalDate()); setEditingId(null); setShowForm(false);
  };

  const beginEdit = (rule: (typeof recurringRules)[number]): void => {
    setEditingId(rule.id);
    setName(rule.name);
    setAmount(`${Math.floor(rule.amountCents / 100)},${String(rule.amountCents % 100).padStart(2, '0')}`);
    setAccountId(rule.accountId);
    setCategoryId(rule.categoryId);
    setFrequency(rule.frequency);
    setIntervalValue(String(rule.intervalValue));
    setNextDueDate(rule.nextDueDate);
    setShowForm(true);
  };

  return <ScrollView contentContainerStyle={styles.content}><View style={styles.header}><Text style={[styles.title, { color: colors.ink }]}>Gastos recurrentes</Text><Text style={[styles.subtitle, { color: colors.inkMuted }]}>Son plantillas: ningún gasto se añade hasta que lo confirmes.</Text></View><View style={[styles.equivalentCard, { backgroundColor: colors.primary, borderColor: colors.primary }]}><View style={[styles.equivalentIcon, { backgroundColor: 'rgba(255,255,255,0.16)' }]}><Ionicons name="repeat-outline" size={20} color={colors.white} /></View><View style={styles.flex}><Text style={styles.equivalentLabel}>COSTE FIJO MENSUAL EQUIVALENTE</Text><MoneyAmount cents={recurringRules.filter((rule) => rule.isActive).reduce((sum, rule) => sum + recurringMonthlyEquivalent(rule), 0)} size="large" color={colors.white} /></View></View>{recurringRules.length > 0 ? <View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>{recurringRules.map((rule) => <View key={rule.id} style={[styles.ruleRow, { borderBottomColor: colors.border, opacity: rule.isActive ? 1 : 0.5 }]}><View style={[styles.ruleIcon, { backgroundColor: rule.isActive ? colors.primarySoft : colors.surfaceMuted }]}><Ionicons name="repeat-outline" size={19} color={rule.isActive ? colors.primary : colors.inkMuted} /></View><View style={styles.flex}><Text style={[styles.ruleName, { color: colors.ink }]}>{rule.name}</Text><Text style={[styles.ruleMeta, { color: colors.inkMuted }]}>{frequencyLabel(rule.frequency, rule.intervalValue)} · {accountNames.get(rule.accountId) ?? 'Cuenta'}{rule.categoryId ? ` · ${categoryNames.get(rule.categoryId) ?? 'Categoría'}` : ''}</Text><Text style={[styles.ruleDate, { color: colors.inkMuted }]}>Próximo: {formatShortDate(rule.nextDueDate)}</Text></View><View style={styles.ruleRight}><MoneyAmount cents={rule.amountCents} size="small" /><Pressable onPress={() => beginEdit(rule)}><Text style={[styles.ruleAction, { color: colors.primary }]}>Editar</Text></Pressable><Pressable onPress={() => toggleRecurringRule(rule.id, !rule.isActive)}><Text style={[styles.ruleAction, { color: colors.primary }]}>{rule.isActive ? 'Pausar' : 'Reactivar'}</Text></Pressable><Pressable onPress={() => Alert.alert('Eliminar recurrente', 'Los movimientos ya confirmados no se eliminarán.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: () => deleteRecurringRule(rule.id) }])}><Ionicons name="trash-outline" size={17} color={colors.negative} /></Pressable></View></View>)}</View> : <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}><Ionicons name="repeat-outline" size={28} color={colors.primary} /><Text style={[styles.emptyTitle, { color: colors.ink }]}>Sin recurrentes todavía</Text><Text style={[styles.emptyText, { color: colors.inkMuted }]}>Añade suscripciones, seguros o pagos fijos para tenerlos a la vista.</Text></View>}{showForm ? <View style={[styles.form, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.formTitle, { color: colors.ink }]}>{editingId ? 'Editar gasto recurrente' : 'Nuevo gasto recurrente'}</Text><FormField label="Nombre" value={name} onChangeText={setName} placeholder="Netflix" autoFocus /><FormField label="Cantidad" value={amount} onChangeText={setAmount} placeholder="13,99" keyboardType="decimal-pad" /><Text style={[styles.label, { color: colors.ink }]}>Cuenta</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices}>{activeAccounts.map((account) => <ChoiceChip key={account.id} label={account.name} selected={accountId === account.id} onPress={() => setAccountId(account.id)} />)}</ScrollView><Text style={[styles.label, { color: colors.ink }]}>Categoría (opcional)</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices}><ChoiceChip label="Sin categoría" selected={!categoryId} onPress={() => setCategoryId(null)} />{activeCategories.map((category) => <ChoiceChip key={category.id} label={category.name} selected={categoryId === category.id} onPress={() => setCategoryId(category.id)} />)}</ScrollView><Text style={[styles.label, { color: colors.ink }]}>Frecuencia</Text><View style={styles.frequency}>{frequencyOptions.map((option) => <ChoiceChip key={option.value} label={option.label} selected={frequency === option.value} onPress={() => setFrequency(option.value)} />)}</View>{frequency === 'every_n_months' ? <FormField label="Cada cuántos meses" value={intervalValue} onChangeText={setIntervalValue} keyboardType="number-pad" /> : null}<FormField label="Próxima fecha" value={nextDueDate} onChangeText={setNextDueDate} placeholder="AAAA-MM-DD" /><View style={styles.formActions}><PrimaryButton label={editingId ? 'Guardar cambios' : 'Crear recurrente'} icon="checkmark-outline" onPress={save} /><PrimaryButton label="Cancelar" variant="quiet" onPress={() => { setShowForm(false); setEditingId(null); }} /></View></View> : <PrimaryButton label="Añadir gasto recurrente" icon="add" onPress={() => setShowForm(true)} style={styles.addButton} />}</ScrollView>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: 50 },
  header: { paddingTop: spacing.sm },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { fontSize: 14, lineHeight: 20, marginBottom: spacing.lg, marginTop: 5 },
  equivalentCard: { alignItems: 'center', borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg, padding: spacing.lg },
  equivalentIcon: { alignItems: 'center', borderRadius: radii.sm, height: 42, justifyContent: 'center', width: 42 },
  equivalentLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: '800', letterSpacing: 1.1, marginBottom: 3 },
  flex: { flex: 1 },
  list: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  ruleRow: { borderBottomWidth: 1, flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.md },
  ruleIcon: { alignItems: 'center', borderRadius: radii.sm, height: 40, justifyContent: 'center', width: 40 },
  ruleName: { fontSize: 15, fontWeight: '800' },
  ruleMeta: { fontSize: 11, marginTop: 4 },
  ruleDate: { fontSize: 11, marginTop: 4 },
  ruleRight: { alignItems: 'flex-end', gap: spacing.sm },
  ruleAction: { fontSize: 11, fontWeight: '700' },
  empty: { alignItems: 'center', borderRadius: radii.md, borderWidth: 1, padding: spacing.xl },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: spacing.md },
  emptyText: { fontSize: 13, lineHeight: 19, marginTop: 4, maxWidth: 280, textAlign: 'center' },
  form: { borderRadius: radii.md, borderWidth: 1, marginTop: spacing.md, padding: spacing.md },
  formTitle: { fontSize: 18, fontWeight: '800', marginBottom: spacing.md },
  label: { fontSize: 13, fontWeight: '700', marginBottom: spacing.sm, marginTop: spacing.sm },
  choices: { paddingBottom: spacing.sm },
  frequency: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  formActions: { gap: spacing.xs },
  addButton: { marginTop: spacing.md },
});
