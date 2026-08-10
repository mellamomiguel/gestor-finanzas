import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

import { ChoiceChip, FormField, MoneyAmount, PrimaryButton } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { defaultDirection, getLatestSalary } from '@/src/domain/finance';
import { centsToInput, parseMoneyInput } from '@/src/domain/money';
import { transactionFormSchema, TransactionFormValues } from '@/src/schemas/transaction';
import { Direction, TransactionType } from '@/src/types/finance';
import { formatLocalDate } from '@/src/utils/dates';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

const typeOptions: { type: TransactionType; label: string; icon: 'cart-outline' | 'arrow-up-outline' | 'briefcase-outline' | 'trending-up-outline' | 'swap-horizontal-outline' }[] = [
  { type: 'expense', label: 'Gasto', icon: 'cart-outline' },
  { type: 'income', label: 'Ingreso', icon: 'arrow-up-outline' },
  { type: 'salary', label: 'Nómina', icon: 'briefcase-outline' },
  { type: 'investment', label: 'Inversión', icon: 'trending-up-outline' },
  { type: 'transfer', label: 'Mover dinero', icon: 'swap-horizontal-outline' },
];

export default function AddTransactionScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const { accounts, categories, transactions, addTransaction, getAccountBalance } = useFinance();
  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const activeCategories = categories.filter((category) => !category.isArchived);
  const initialType = typeOptions.some((option) => option.type === params.type) ? (params.type as TransactionType) : 'expense';
  const [type, setType] = useState<TransactionType>(initialType);
  const [investmentDirection, setInvestmentDirection] = useState<Direction>('out');
  const firstAccount = activeAccounts[0]?.id ?? '';
  const firstCategory = activeCategories[0]?.id ?? null;
  const lastSalary = getLatestSalary(transactions);
  const initialAccount = initialType === 'salary' && lastSalary?.accountId ? lastSalary.accountId : firstAccount;
  const { control, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      amount: initialType === 'salary' && lastSalary ? centsToInput(lastSalary.amountCents) : '',
      accountId: initialAccount,
      destinationAccountId: activeAccounts[1]?.id ?? null,
      categoryId: firstCategory,
      title: '',
      note: '',
      occurredOn: formatLocalDate(),
    },
  });
  const selectedAccountId = watch('accountId');
  const selectedDestinationId = watch('destinationAccountId');
  const amountText = watch('amount');
  const amountCents = parseMoneyInput(amountText) ?? 0;
  const selectedAccountBalance = selectedAccountId ? getAccountBalance(selectedAccountId) : 0;
  const makesAccountNegative =
    (type === 'expense' || (type === 'investment' && investmentDirection === 'out') || type === 'transfer') &&
    selectedAccountBalance - amountCents < 0;

  const submit = (values: TransactionFormValues): void => {
    const parsedAmount = parseMoneyInput(values.amount);
    if (!parsedAmount) {
      return;
    }
    if (type === 'transfer' && (!values.destinationAccountId || values.destinationAccountId === values.accountId)) {
      return;
    }
    if (type === 'expense' && !values.categoryId) {
      return;
    }

    const categoryName = activeCategories.find((category) => category.id === values.categoryId)?.name;
    addTransaction({
      type,
      amountCents: parsedAmount,
      direction: type === 'investment' ? investmentDirection : defaultDirection(type),
      accountId: values.accountId || null,
      destinationAccountId: type === 'transfer' ? values.destinationAccountId : null,
      categoryId: type === 'expense' ? values.categoryId : null,
      title: values.title.trim() || (type === 'expense' ? categoryName ?? 'Gasto' : type === 'salary' ? 'Nómina' : null),
      note: values.note.trim() || null,
      occurredOn: values.occurredOn,
    });
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={[styles.question, { color: colors.ink }]}>¿Qué quieres registrar?</Text>
      <Text style={[styles.helper, { color: colors.inkMuted }]}>Elige un tipo y completa solo lo necesario.</Text>

      <ScrollView contentContainerStyle={styles.typeRow} horizontal showsHorizontalScrollIndicator={false}>
        {typeOptions.map((option) => <ChoiceChip key={option.type} label={option.label} icon={option.icon} selected={type === option.type} onPress={() => setType(option.type)} />)}
      </ScrollView>

      {type === 'investment' ? (
        <View style={styles.directionBlock}>
          <Text style={[styles.label, { color: colors.ink }]}>Flujo de inversión</Text>
          <View style={styles.directionRow}>
            <ChoiceChip label="Dinero invertido" selected={investmentDirection === 'out'} onPress={() => setInvestmentDirection('out')} />
            <ChoiceChip label="Dinero recuperado" selected={investmentDirection === 'in'} onPress={() => setInvestmentDirection('in')} />
          </View>
        </View>
      ) : null}

      <View style={[styles.amountBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.amountLabel, { color: colors.inkMuted }]}>CANTIDAD</Text>
        <Controller
          control={control}
          name="amount"
          render={({ field: { onChange, onBlur, value } }) => <FormField label="" value={value} onChangeText={onChange} onBlur={onBlur} placeholder="0,00" keyboardType="decimal-pad" autoFocus style={styles.amountInput} error={errors.amount?.message} />}
        />
        {makesAccountNegative ? <View style={[styles.warning, { backgroundColor: colors.negativeSoft }]}><Ionicons name="warning-outline" size={16} color={colors.negative} /><Text style={[styles.warningText, { color: colors.negative }]}>Este movimiento dejará la cuenta en negativo.</Text></View> : null}
      </View>

      <Text style={[styles.label, { color: colors.ink }]}>Cuenta</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.optionsRow}>
        {activeAccounts.map((account) => <ChoiceChip key={account.id} label={account.name} selected={selectedAccountId === account.id} onPress={() => setValue('accountId', account.id)} icon={account.type === 'savings' ? 'lock-closed-outline' : 'wallet-outline'} />)}
      </ScrollView>
      {errors.accountId?.message ? <Text style={[styles.inlineError, { color: colors.negative }]}>{errors.accountId.message}</Text> : null}

      {type === 'transfer' ? (
        <>
          <Text style={[styles.label, { color: colors.ink }]}>Cuenta destino</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.optionsRow}>
            {activeAccounts.filter((account) => account.id !== selectedAccountId).map((account) => <ChoiceChip key={account.id} label={account.name} selected={selectedDestinationId === account.id} onPress={() => setValue('destinationAccountId', account.id)} icon="arrow-forward-outline" />)}
          </ScrollView>
          {selectedDestinationId === selectedAccountId ? <Text style={[styles.inlineError, { color: colors.negative }]}>El origen y el destino deben ser distintos.</Text> : null}
        </>
      ) : null}

      {type === 'expense' ? (
        <>
          <Text style={[styles.label, { color: colors.ink }]}>Categoría</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.optionsRow}>
            {activeCategories.map((category) => <ChoiceChip key={category.id} label={category.name} selected={watch('categoryId') === category.id} onPress={() => setValue('categoryId', category.id)} />)}
          </ScrollView>
        </>
      ) : null}

      <Controller control={control} name="title" render={({ field: { onChange, onBlur, value } }) => <FormField label={type === 'investment' ? 'Nombre o concepto' : 'Descripción (opcional)'} value={value} onChangeText={onChange} onBlur={onBlur} placeholder={type === 'salary' ? 'Nómina agosto' : type === 'investment' ? 'S&P 500' : 'Cena, Bizum...' } error={errors.title?.message} />} />
      <Controller control={control} name="occurredOn" render={({ field: { onChange, onBlur, value } }) => <FormField label="Fecha" value={value} onChangeText={onChange} onBlur={onBlur} placeholder="AAAA-MM-DD" autoCapitalize="none" error={errors.occurredOn?.message} />} />
      <Controller control={control} name="note" render={({ field: { onChange, onBlur, value } }) => <FormField label="Nota (opcional)" value={value} onChangeText={onChange} onBlur={onBlur} placeholder="Añade un detalle" multiline numberOfLines={3} textAlignVertical="top" error={errors.note?.message} />} />

      <PrimaryButton label="Guardar movimiento" icon="checkmark-outline" disabled={isSubmitting || activeAccounts.length === 0} onPress={handleSubmit(submit)} style={styles.saveButton} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: 50 },
  question: { fontSize: 25, fontWeight: '800', letterSpacing: -0.4 },
  helper: { fontSize: 14, marginTop: 5 },
  typeRow: { paddingBottom: spacing.md, paddingTop: spacing.lg },
  directionBlock: { marginBottom: spacing.sm },
  directionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  label: { fontSize: 13, fontWeight: '700', marginBottom: spacing.sm, marginTop: spacing.md },
  amountBox: { borderRadius: radii.md, borderWidth: 1, marginBottom: spacing.md, padding: spacing.md },
  amountLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  amountInput: { borderWidth: 0, fontSize: 32, fontWeight: '800', minHeight: 54, paddingHorizontal: 0, paddingVertical: 0 },
  warning: { alignItems: 'center', borderRadius: radii.sm, flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, padding: spacing.sm },
  warningText: { flex: 1, fontSize: 12, fontWeight: '600' },
  optionsRow: { paddingBottom: 2 },
  inlineError: { fontSize: 12, marginTop: 5 },
  saveButton: { marginTop: spacing.lg },
});
