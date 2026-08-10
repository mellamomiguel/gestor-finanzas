import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChoiceChip, FormField, MoneyAmount, PrimaryButton, TransactionIcon } from '@/src/components/ui';
import { TRANSACTION_LABELS } from '@/src/constants/finance';
import { useFinance } from '@/src/context/FinanceContext';
import { centsToInput, parseMoneyInput } from '@/src/domain/money';
import { Direction } from '@/src/types/finance';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

export default function TransactionDetailScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions, categories, accounts, updateTransaction, deleteTransaction } = useFinance();
  const transaction = transactions.find((candidate) => candidate.id === id);
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(transaction ? centsToInput(transaction.amountCents) : '');
  const [title, setTitle] = useState(transaction?.title ?? '');
  const [note, setNote] = useState(transaction?.note ?? '');
  const [occurredOn, setOccurredOn] = useState(transaction?.occurredOn ?? '');
  const [accountId, setAccountId] = useState(transaction?.accountId ?? '');
  const [destinationAccountId, setDestinationAccountId] = useState(transaction?.destinationAccountId ?? '');
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? '');
  const [investmentDirection, setInvestmentDirection] = useState<Direction>(transaction?.direction ?? 'out');

  if (!transaction) {
    return <View style={[styles.notFound, { backgroundColor: colors.background }]}><Text style={[styles.notFoundText, { color: colors.ink }]}>Movimiento no encontrado.</Text></View>;
  }

  const accountName = accounts.find((account) => account.id === transaction.accountId)?.name;
  const destinationName = accounts.find((account) => account.id === transaction.destinationAccountId)?.name;
  const categoryName = categories.find((category) => category.id === transaction.categoryId)?.name;
  const isPositive = transaction.type === 'income' || transaction.type === 'salary' || (transaction.type === 'investment' && transaction.direction === 'in');

  const save = (): void => {
    const amountCents = parseMoneyInput(amount);
    if (amountCents === null || !occurredOn.match(/^\d{4}-\d{2}-\d{2}$/)) {
      Alert.alert('Revisa el movimiento', 'La cantidad y la fecha no son válidas.');
      return;
    }
    updateTransaction(transaction.id, {
      type: transaction.type,
      amountCents,
      direction: transaction.type === 'investment' ? investmentDirection : transaction.direction,
      accountId,
      destinationAccountId: transaction.type === 'transfer' ? destinationAccountId : null,
      categoryId: transaction.type === 'expense' ? categoryId || null : null,
      title: title.trim() || null,
      note: note.trim() || null,
      occurredOn,
      recurringRuleId: transaction.recurringRuleId,
    });
    setEditing(false);
  };

  const remove = (): void => {
    Alert.alert('¿Eliminar este movimiento?', 'Esta acción modificará tus estadísticas y el saldo calculado.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => { deleteTransaction(transaction.id); router.back(); } },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <TransactionIcon type={transaction.type} direction={transaction.direction} />
        <Text style={[styles.typeLabel, { color: colors.inkMuted }]}>{TRANSACTION_LABELS[transaction.type]}</Text>
        <Text style={[styles.heroTitle, { color: colors.ink }]}>{transaction.title || categoryName || 'Movimiento'}</Text>
        <MoneyAmount cents={isPositive ? transaction.amountCents : -transaction.amountCents} signed size="hero" color={transaction.type === 'investment' ? colors.investment : isPositive ? colors.positive : transaction.type === 'transfer' ? colors.neutral : colors.negative} />
        <Text style={[styles.date, { color: colors.inkMuted }]}>{transaction.occurredOn}</Text>
      </View>

      {editing ? (
        <View style={[styles.editCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <FormField label="Cantidad" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
          <FormField label="Descripción" value={title} onChangeText={setTitle} />
          <FormField label="Fecha" value={occurredOn} onChangeText={setOccurredOn} />
          <Text style={[styles.label, { color: colors.ink }]}>Cuenta</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices}>
            {accounts.filter((account) => !account.isArchived).map((account) => <ChoiceChip key={account.id} label={account.name} selected={accountId === account.id} onPress={() => setAccountId(account.id)} />)}
          </ScrollView>
          {transaction.type === 'transfer' ? <><Text style={[styles.label, { color: colors.ink }]}>Destino</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices}>{accounts.filter((account) => !account.isArchived && account.id !== accountId).map((account) => <ChoiceChip key={account.id} label={account.name} selected={destinationAccountId === account.id} onPress={() => setDestinationAccountId(account.id)} />)}</ScrollView></> : null}
          {transaction.type === 'expense' ? <><Text style={[styles.label, { color: colors.ink }]}>Categoría</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices}>{categories.filter((category) => !category.isArchived).map((category) => <ChoiceChip key={category.id} label={category.name} selected={categoryId === category.id} onPress={() => setCategoryId(category.id)} />)}</ScrollView></> : null}
          {transaction.type === 'investment' ? <><Text style={[styles.label, { color: colors.ink }]}>Dirección</Text><View style={styles.choices}><ChoiceChip label="Invertido" selected={investmentDirection === 'out'} onPress={() => setInvestmentDirection('out')} /><ChoiceChip label="Recuperado" selected={investmentDirection === 'in'} onPress={() => setInvestmentDirection('in')} /></View></> : null}
          <FormField label="Nota" value={note} onChangeText={setNote} multiline numberOfLines={3} textAlignVertical="top" />
          <PrimaryButton label="Guardar cambios" icon="checkmark-outline" onPress={save} />
          <PrimaryButton label="Cancelar" variant="quiet" onPress={() => setEditing(false)} />
        </View>
      ) : (
        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <InfoLine label="Cuenta" value={accountName ?? 'Sin cuenta'} />
          {transaction.type === 'transfer' ? <InfoLine label="Destino" value={destinationName ?? 'Sin cuenta'} /> : null}
          {categoryName ? <InfoLine label="Categoría" value={categoryName} /> : null}
          <InfoLine label="Fecha" value={transaction.occurredOn} />
          {transaction.note ? <InfoLine label="Nota" value={transaction.note} /> : null}
        </View>
      )}

      {!editing ? <View style={styles.actions}><PrimaryButton label="Editar movimiento" icon="create-outline" variant="secondary" onPress={() => setEditing(true)} /><PrimaryButton label="Eliminar movimiento" icon="trash-outline" variant="danger" onPress={remove} /></View> : null}
    </ScrollView>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  const colors = useAppColors();
  return <View style={[styles.infoLine, { borderBottomColor: colors.border }]}><Text style={[styles.infoLabel, { color: colors.inkMuted }]}>{label}</Text><Text style={[styles.infoValue, { color: colors.ink }]}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: 50 },
  hero: { alignItems: 'center', paddingVertical: spacing.lg },
  typeLabel: { fontSize: 12, fontWeight: '700', marginTop: spacing.sm, textTransform: 'uppercase' },
  heroTitle: { fontSize: 24, fontWeight: '800', marginVertical: spacing.xs, textAlign: 'center' },
  date: { fontSize: 13, marginTop: spacing.xs },
  infoCard: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  infoLine: { borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', minHeight: 54, paddingVertical: spacing.md },
  infoLabel: { fontSize: 13 },
  infoValue: { flex: 1, fontSize: 14, fontWeight: '700', marginLeft: spacing.md, textAlign: 'right' },
  actions: { gap: spacing.sm, marginTop: spacing.lg },
  editCard: { borderRadius: radii.md, borderWidth: 1, padding: spacing.md },
  label: { fontSize: 13, fontWeight: '700', marginBottom: spacing.sm, marginTop: spacing.xs },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingBottom: spacing.sm },
  notFound: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  notFoundText: { fontSize: 16, fontWeight: '700' },
});
