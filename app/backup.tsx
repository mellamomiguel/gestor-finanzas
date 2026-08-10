import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { centsToInput } from '@/src/domain/money';
import { backupSchema } from '@/src/schemas/backup';
import { formatLocalDate } from '@/src/utils/dates';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

export default function BackupScreen() {
  const colors = useAppColors();
  const { exportBackup, importBackup, transactions } = useFinance();
  const [working, setWorking] = useState(false);

  const shareFile = async (contents: string, filename: string, mimeType: string): Promise<void> => {
    const directory = FileSystem.documentDirectory;
    if (!directory) {
      Alert.alert('No disponible', 'No se ha encontrado una carpeta local para crear la copia.');
      return;
    }
    setWorking(true);
    try {
      const uri = `${directory}${filename}`;
      await FileSystem.writeAsStringAsync(uri, contents);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType, dialogTitle: filename });
      } else {
        Alert.alert('Archivo creado', filename);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('No se ha podido exportar', 'Inténtalo de nuevo.');
    } finally {
      setWorking(false);
    }
  };

  const exportJson = (): Promise<void> => {
    const payload = exportBackup();
    return shareFile(JSON.stringify(payload, null, 2), `finanzas-backup-${formatLocalDate()}.json`, 'application/json');
  };

  const exportCsv = (): Promise<void> => {
    const payload = exportBackup();
    const accountNames = new Map(payload.accounts.map((account) => [account.id, account.name]));
    const categoryNames = new Map(payload.categories.map((category) => [category.id, category.name]));
    const header = ['fecha', 'tipo', 'direccion', 'cantidad', 'cuenta', 'cuenta_destino', 'categoria', 'descripcion', 'nota', 'recurrente'];
    const rows = payload.transactions.map((transaction) => [transaction.occurredOn, transaction.type, transaction.direction ?? '', centsToInput(transaction.amountCents), transaction.accountId ? accountNames.get(transaction.accountId) ?? '' : '', transaction.destinationAccountId ? accountNames.get(transaction.destinationAccountId) ?? '' : '', transaction.categoryId ? categoryNames.get(transaction.categoryId) ?? '' : '', transaction.title ?? '', transaction.note ?? '', transaction.recurringRuleId ? 'sí' : 'no']);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(';')).join('\n');
    return shareFile(`\ufeff${csv}`, `finanzas-movimientos-${formatLocalDate()}.csv`, 'text/csv');
  };

  const importJson = async (): Promise<void> => {
    const result = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
    if (result.canceled || !result.assets[0]) return;
    setWorking(true);
    try {
      const text = await FileSystem.readAsStringAsync(result.assets[0].uri);
      const parsed = backupSchema.safeParse(JSON.parse(text));
      if (!parsed.success) {
        Alert.alert('Copia no válida', 'El archivo no tiene el formato de Finanzas.');
        return;
      }
      const data = parsed.data;
      Alert.alert('Reemplazar datos', `Se importarán ${data.accounts.length} cuentas y ${data.transactions.length} movimientos. Tus datos actuales serán reemplazados.`, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Importar', style: 'destructive', onPress: () => importBackup(data) }]);
    } catch (error) {
      console.error(error);
      Alert.alert('No se ha podido leer la copia', 'Selecciona un JSON exportado por esta app.');
    } finally {
      setWorking(false);
    }
  };

  return <View style={[styles.screen, { backgroundColor: colors.background }]}><View style={styles.content}><Text style={[styles.title, { color: colors.ink }]}>Copias y exportación</Text><Text style={[styles.subtitle, { color: colors.inkMuted }]}>Tus datos son locales. Exporta una copia de vez en cuando para no perderlos.</Text><View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.icon, { backgroundColor: colors.primarySoft }]}><Text style={[styles.iconText, { color: colors.primary }]}>JSON</Text></View><View style={styles.flex}><Text style={[styles.cardTitle, { color: colors.ink }]}>Copia completa</Text><Text style={[styles.cardText, { color: colors.inkMuted }]}>Cuentas, categorías, movimientos, recurrentes y ajustes.</Text></View></View><PrimaryButton label="Exportar copia JSON" icon="download-outline" disabled={working} onPress={exportJson} /><PrimaryButton label="Restaurar copia JSON" icon="cloud-upload-outline" variant="secondary" disabled={working} onPress={importJson} style={styles.buttonGap} /><View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, marginTop: spacing.xl }]}><View style={[styles.icon, { backgroundColor: colors.positiveSoft }]}><Text style={[styles.iconText, { color: colors.positive }]}>CSV</Text></View><View style={styles.flex}><Text style={[styles.cardTitle, { color: colors.ink }]}>Movimientos en CSV</Text><Text style={[styles.cardText, { color: colors.inkMuted }]}>{transactions.length} movimientos listos para exportar.</Text></View></View><PrimaryButton label="Exportar movimientos CSV" icon="document-text-outline" variant="secondary" disabled={working || transactions.length === 0} onPress={exportCsv} /><Text style={[styles.warning, { color: colors.inkMuted }]}>Restaurar reemplaza todos los datos actuales. No se hace merge automático.</Text></View></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.md, paddingTop: spacing.xl },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { fontSize: 14, lineHeight: 21, marginTop: 6 },
  card: { alignItems: 'center', borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, marginTop: spacing.xl, padding: spacing.md },
  icon: { alignItems: 'center', borderRadius: radii.sm, height: 42, justifyContent: 'center', width: 42 },
  iconText: { fontSize: 10, fontWeight: '900' },
  flex: { flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  cardText: { fontSize: 12, lineHeight: 17, marginTop: 3 },
  buttonGap: { marginTop: spacing.sm },
  warning: { fontSize: 12, lineHeight: 18, marginTop: spacing.xl },
});
