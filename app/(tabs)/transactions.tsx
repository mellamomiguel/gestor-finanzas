import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChoiceChip, EmptyState, FormField, PageScroll, SectionHeader, TransactionRow } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { TRANSACTION_LABELS } from '@/src/constants/finance';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

type Filter = 'all' | 'expense' | 'income' | 'salary' | 'investment' | 'transfer';

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'expense', label: 'Gastos' },
  { value: 'income', label: 'Ingresos' },
  { value: 'salary', label: 'Nóminas' },
  { value: 'investment', label: 'Inversiones' },
  { value: 'transfer', label: 'Transferencias' },
];

export default function TransactionsScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const { transactions, categories, accounts } = useFinance();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return transactions.filter((transaction) => {
      const matchesType = filter === 'all' || transaction.type === filter;
      const searchable = [
        transaction.title,
        transaction.note,
        transaction.categoryId ? categoryNames.get(transaction.categoryId) : '',
        transaction.accountId ? accountNames.get(transaction.accountId) : '',
      ].filter(Boolean).join(' ').toLocaleLowerCase();
      return matchesType && (!query || searchable.includes(query));
    });
  }, [accountNames, categoryNames, filter, search, transactions]);

  return (
    <PageScroll contentStyle={styles.content}>
      <View style={styles.headerRow}>
        <View><Text style={[styles.eyebrow, { color: colors.inkMuted }]}>HISTÓRICO</Text><Text style={[styles.title, { color: colors.ink }]}>Movimientos</Text></View>
        <Ionicons name="search-outline" size={24} color={colors.inkMuted} />
      </View>
      <FormField label="Buscar" value={search} onChangeText={setSearch} placeholder="Cena, supermercado..." autoCapitalize="none" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {filters.map((item) => <ChoiceChip key={item.value} label={item.label} selected={filter === item.value} onPress={() => setFilter(item.value)} />)}
      </ScrollView>
      <SectionHeader title={`${filteredTransactions.length} ${filteredTransactions.length === 1 ? 'movimiento' : 'movimientos'}`} />
      {filteredTransactions.length > 0 ? (
        <View style={[styles.listCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {filteredTransactions.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} categoryName={transaction.categoryId ? categoryNames.get(transaction.categoryId) : undefined} accountName={transaction.accountId ? accountNames.get(transaction.accountId) : undefined} destinationName={transaction.destinationAccountId ? accountNames.get(transaction.destinationAccountId) : undefined} onPress={() => router.push(`/transaction/${transaction.id}`)} />)}
        </View>
      ) : (
        <EmptyState icon="search-outline" title="No hay resultados" message={search ? 'Prueba con otra búsqueda o cambia el filtro.' : 'Todavía no has registrado movimientos.'} />
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg },
  headerRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.lg },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 4 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  filterRow: { paddingBottom: spacing.lg },
  listCard: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
});
