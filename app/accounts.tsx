import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AccountPill, ChoiceChip, FormField, MoneyAmount, PrimaryButton } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { parseMoneyInput } from '@/src/domain/money';
import { AccountType } from '@/src/types/finance';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

export default function AccountsScreen() {
  const colors = useAppColors();
  const { accounts, addAccount, updateAccount, archiveAccount, restoreAccount, getAccountBalance } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [type, setType] = useState<AccountType>('available');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<AccountType>('available');
  const active = accounts.filter((account) => !account.isArchived);
  const archived = accounts.filter((account) => account.isArchived);

  const save = (): void => {
    const parsed = parseMoneyInput(balance || '0');
    if (!name.trim() || parsed === null) {
      Alert.alert('Revisa los datos', 'Necesitas un nombre y un saldo válido.');
      return;
    }
    addAccount({ name: name.trim(), type, initialBalanceCents: parsed });
    setName('');
    setBalance('');
    setType('available');
    setShowForm(false);
  };

  const archive = (id: string, accountName: string): void => {
    Alert.alert('Archivar cuenta', `${accountName} dejará de aparecer en formularios nuevos, pero conservará su histórico.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Archivar', style: 'destructive', onPress: () => archiveAccount(id) },
    ]);
  };

  const beginEdit = (id: string): void => {
    const account = accounts.find((candidate) => candidate.id === id);
    if (!account) return;
    setEditingId(id);
    setEditName(account.name);
    setEditType(account.type);
  };

  const saveEdit = (): void => {
    if (!editingId || !editName.trim()) return;
    updateAccount(editingId, { name: editName.trim(), type: editType });
    setEditingId(null);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.intro}><Text style={[styles.title, { color: colors.ink }]}>Tus cuentas</Text><Text style={[styles.subtitle, { color: colors.inkMuted }]}>El saldo se calcula desde el saldo inicial y tus movimientos.</Text></View>
      {active.map((account) => <View key={account.id} style={[styles.accountCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={styles.accountHeader}><View style={[styles.accountIcon, { backgroundColor: account.type === 'savings' ? colors.positiveSoft : colors.primarySoft }]}><Ionicons name={account.type === 'savings' ? 'lock-closed-outline' : 'wallet-outline'} size={22} color={account.type === 'savings' ? colors.positive : colors.primary} /></View><View style={styles.flex}><Text style={[styles.accountName, { color: colors.ink }]}>{account.name}</Text><Text style={[styles.accountType, { color: colors.inkMuted }]}>{account.type === 'savings' ? 'Cuenta de ahorro' : 'Cuenta disponible'}</Text></View><MoneyAmount cents={getAccountBalance(account.id)} size="medium" /></View><View style={[styles.accountFooter, { borderTopColor: colors.border }]}><Text style={[styles.initial, { color: colors.inkMuted }]}>Saldo inicial: {<MoneyAmount cents={account.initialBalanceCents} size="small" color={colors.inkMuted} />}</Text><View style={styles.footerActions}><Pressable onPress={() => beginEdit(account.id)}><Text style={[styles.archiveText, { color: colors.primary }]}>Editar</Text></Pressable><Pressable onPress={() => archive(account.id, account.name)}><Text style={[styles.archiveText, { color: colors.negative }]}>Archivar</Text></Pressable></View></View>{editingId === account.id ? <View style={[styles.editForm, { borderTopColor: colors.border }]}><FormField label="Nombre" value={editName} onChangeText={setEditName} /><View style={styles.choiceRow}><ChoiceChip label="Disponible" selected={editType === 'available'} onPress={() => setEditType('available')} /><ChoiceChip label="Ahorro" selected={editType === 'savings'} onPress={() => setEditType('savings')} /></View><PrimaryButton label="Guardar cuenta" onPress={saveEdit} /><PrimaryButton label="Cancelar" variant="quiet" onPress={() => setEditingId(null)} /></View> : null}</View>)}
      {active.length === 0 ? <Text style={[styles.emptyText, { color: colors.inkMuted }]}>No tienes cuentas activas.</Text> : null}
      {showForm ? <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.formTitle, { color: colors.ink }]}>Nueva cuenta</Text><FormField label="Nombre" value={name} onChangeText={setName} placeholder="Cuenta secundaria" autoFocus /><Text style={[styles.label, { color: colors.ink }]}>Tipo</Text><View style={styles.choiceRow}><ChoiceChip label="Disponible" selected={type === 'available'} onPress={() => setType('available')} icon="wallet-outline" /><ChoiceChip label="Ahorro" selected={type === 'savings'} onPress={() => setType('savings')} icon="lock-closed-outline" /></View><FormField label="Saldo inicial" value={balance} onChangeText={setBalance} placeholder="0,00" keyboardType="decimal-pad" /><View style={styles.formActions}><PrimaryButton label="Crear cuenta" icon="checkmark-outline" onPress={save} /><PrimaryButton label="Cancelar" variant="quiet" onPress={() => setShowForm(false)} /></View></View> : <PrimaryButton label="Añadir cuenta" icon="add" onPress={() => setShowForm(true)} style={styles.addButton} />}
      {archived.length > 0 ? <View style={styles.archived}><Text style={[styles.archivedTitle, { color: colors.inkMuted }]}>ARCHIVADAS</Text>{archived.map((account) => <View key={account.id} style={styles.archivedRow}><AccountPill name={account.name} type={account.type} balanceCents={getAccountBalance(account.id)} /><Pressable onPress={() => restoreAccount(account.id)}><Text style={[styles.archiveText, { color: colors.primary }]}>Restaurar</Text></Pressable></View>)}</View> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: 50 },
  intro: { marginBottom: spacing.lg, paddingTop: spacing.sm },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { fontSize: 14, lineHeight: 20, marginTop: 5 },
  accountCard: { borderRadius: radii.md, borderWidth: 1, marginBottom: spacing.sm, padding: spacing.md },
  accountHeader: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  accountIcon: { alignItems: 'center', borderRadius: radii.sm, height: 46, justifyContent: 'center', width: 46 },
  flex: { flex: 1 },
  accountName: { fontSize: 16, fontWeight: '800' },
  accountType: { fontSize: 12, marginTop: 3 },
  accountFooter: { alignItems: 'center', borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md, paddingTop: spacing.sm },
  footerActions: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  initial: { alignItems: 'center', fontSize: 11 },
  archiveText: { fontSize: 12, fontWeight: '700' },
  emptyText: { fontSize: 14, paddingVertical: spacing.lg },
  formCard: { borderRadius: radii.md, borderWidth: 1, marginTop: spacing.md, padding: spacing.md },
  formTitle: { fontSize: 18, fontWeight: '800', marginBottom: spacing.md },
  label: { fontSize: 13, fontWeight: '700', marginBottom: spacing.sm },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  formActions: { gap: spacing.xs },
  addButton: { marginTop: spacing.md },
  archived: { marginTop: spacing.xl },
  archivedTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1.3, marginBottom: spacing.sm },
  editForm: { borderTopWidth: 1, marginTop: spacing.md, paddingTop: spacing.md },
  archivedRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
});
