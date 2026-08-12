import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Alert, Appearance, Pressable, StyleSheet, Text, View } from 'react-native';

import { PageScroll } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

export default function SettingsScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const { accounts, categories, recurringRules, settings, setSetting } = useFinance();
  const payrollDay = settings.payroll_day;
  const appearance = settings.appearance ?? 'system';
  const choosePayrollDay = (): void => {
    Alert.prompt('Día aproximado de nómina', 'Indica el día del mes (1-31).', (value) => {
      const day = Number(value);
      if (Number.isInteger(day) && day >= 1 && day <= 31) setSetting('payroll_day', String(day));
    }, 'plain-text', payrollDay ?? '');
  };
  const chooseAppearance = (): void => {
    Alert.alert('Apariencia', 'Elige cómo quieres ver la aplicación.', [
      { text: 'Según el sistema', onPress: () => { Appearance.setColorScheme(null); setSetting('appearance', 'system'); } },
      { text: 'Claro', onPress: () => { Appearance.setColorScheme('light'); setSetting('appearance', 'light'); } },
      { text: 'Oscuro', onPress: () => { Appearance.setColorScheme('dark'); setSetting('appearance', 'dark'); } },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };
  return (
    <PageScroll contentStyle={styles.content}>
      <View style={styles.header}><Text style={[styles.eyebrow, { color: colors.inkMuted }]}>TU ESPACIO</Text><Text style={[styles.title, { color: colors.ink }]}>Ajustes</Text></View>
      <SettingsGroup title="Organización">
        <SettingsRow icon="wallet-outline" title="Cuentas" detail={`${accounts.filter((account) => !account.isArchived).length} activas`} onPress={() => router.push('/accounts')} />
        <SettingsRow icon="pricetags-outline" title="Categorías" detail={`${categories.filter((category) => !category.isArchived).length} disponibles`} onPress={() => router.push('/categories')} />
        <SettingsRow icon="repeat-outline" title="Gastos recurrentes" detail={`${recurringRules.filter((rule) => rule.isActive).length} activos`} onPress={() => router.push('/recurring')} />
      </SettingsGroup>
      <SettingsGroup title="Datos">
        <SettingsRow icon="archive-outline" title="Copias y exportación" detail="JSON y CSV" onPress={() => router.push('/backup')} />
        <SettingsRow icon="calendar-outline" title="Día aproximado de nómina" detail={payrollDay ? `Día ${payrollDay}` : 'No configurado'} onPress={choosePayrollDay} />
      </SettingsGroup>
      <SettingsGroup title="Preferencias">
        <SettingsRow icon="logo-euro" title="Moneda" detail="EUR · Euro" onPress={() => Alert.alert('Moneda', 'La aplicación utiliza euros (€) actualmente.')} />
        <SettingsRow icon="contrast-outline" title="Apariencia" detail={appearance === 'dark' ? 'Oscura' : appearance === 'light' ? 'Clara' : 'Según el sistema'} onPress={chooseAppearance} />
      </SettingsGroup>
      <View style={[styles.aboutCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.aboutMark, { backgroundColor: colors.primary }]}><Text style={styles.aboutMarkText}>€</Text></View><View style={styles.flex}><Text style={[styles.aboutTitle, { color: colors.ink }]}>Finanzas personales</Text><Text style={[styles.aboutText, { color: colors.inkMuted }]}>Local-first · Tus datos permanecen en este dispositivo.</Text></View><Text style={[styles.version, { color: colors.inkMuted }]}>v1.0</Text></View>
    </PageScroll>
  );
}

function SettingsGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useAppColors();
  return <View style={styles.group}><Text style={[styles.groupTitle, { color: colors.inkMuted }]}>{title.toUpperCase()}</Text><View style={[styles.groupCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View></View>;
}

function SettingsRow({ icon, title, detail, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; detail: string; onPress: () => void }) {
  const colors = useAppColors();
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.row, { borderBottomColor: colors.border, opacity: pressed ? 0.7 : 1 }]}><View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}><Ionicons name={icon} size={18} color={colors.primary} /></View><View style={styles.flex}><Text style={[styles.rowTitle, { color: colors.ink }]}>{title}</Text><Text style={[styles.rowDetail, { color: colors.inkMuted }]}>{detail}</Text></View><Ionicons name="chevron-forward" size={18} color={colors.inkMuted} /></Pressable>;
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg },
  header: { marginBottom: spacing.xl },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 4 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  group: { marginBottom: spacing.lg },
  groupTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: spacing.sm },
  groupCard: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  row: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', gap: spacing.sm, minHeight: 70 },
  rowIcon: { alignItems: 'center', borderRadius: radii.sm, height: 36, justifyContent: 'center', width: 36 },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowDetail: { fontSize: 12, marginTop: 3 },
  flex: { flex: 1 },
  aboutCard: { alignItems: 'center', borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: spacing.sm, padding: spacing.md },
  aboutMark: { alignItems: 'center', borderRadius: 12, height: 42, justifyContent: 'center', width: 42 },
  aboutMarkText: { color: '#FFFFFF', fontSize: 21, fontWeight: '800' },
  aboutTitle: { fontSize: 14, fontWeight: '700' },
  aboutText: { fontSize: 11, lineHeight: 16, marginTop: 3 },
  version: { fontSize: 11 },
});
