import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FormField, PrimaryButton } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { parseMoneyInput } from '@/src/domain/money';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

export default function OnboardingScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const { completeOnboarding } = useFinance();
  const [step, setStep] = useState(0);
  const [mainName, setMainName] = useState('Cuenta principal');
  const [mainBalance, setMainBalance] = useState('');
  const [savingsEnabled, setSavingsEnabled] = useState(false);
  const [savingsName, setSavingsName] = useState('Ahorros');
  const [savingsBalance, setSavingsBalance] = useState('');
  const [error, setError] = useState<string | null>(null);

  const continueToAccounts = (): void => {
    const parsedBalance = parseMoneyInput(mainBalance);
    if (!mainName.trim()) {
      setError('Ponle un nombre a tu cuenta principal.');
      return;
    }
    if (parsedBalance === null) {
      setError('Introduce un saldo válido, por ejemplo 1.250,00.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const finish = (): void => {
    const parsedMainBalance = parseMoneyInput(mainBalance);
    const parsedSavingsBalance = parseMoneyInput(savingsBalance || '0');
    if (parsedMainBalance === null || (savingsEnabled && parsedSavingsBalance === null)) {
      setError('Revisa los saldos introducidos.');
      return;
    }
    if (savingsEnabled && !savingsName.trim()) {
      setError('Ponle un nombre a tu cuenta de ahorro.');
      return;
    }

    completeOnboarding(
      { name: mainName.trim(), type: 'available', initialBalanceCents: parsedMainBalance },
      savingsEnabled
        ? { name: savingsName.trim(), type: 'savings', initialBalanceCents: parsedSavingsBalance ?? 0 }
        : undefined,
    );
    router.replace('/(tabs)');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <View style={styles.logoMark}><Text style={styles.logoText}>€</Text></View>
          <Text style={[styles.stepText, { color: colors.inkMuted }]}>{step + 1} de 3</Text>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progress, { backgroundColor: colors.accent, width: `${((step + 1) / 3) * 100}%` }]} />
        </View>

        {step === 0 ? (
          <View style={styles.heroBlock}>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>CONTROL PERSONAL</Text>
            <Text style={[styles.title, { color: colors.ink }]}>Tu dinero, claro y sin ruido.</Text>
            <Text style={[styles.description, { color: colors.inkMuted }]}>Controla lo que tienes, lo que gastas, lo que ahorras y lo que inviertes. Todo queda en este dispositivo.</Text>
            <View style={[styles.featureList, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Feature icon="01" text="Registra un movimiento en segundos" />
              <Feature icon="02" text="Separa disponible, ahorro e inversión" />
              <Feature icon="03" text="Entiende cómo evoluciona tu dinero" />
            </View>
            <PrimaryButton label="Empezar" icon="arrow-forward-outline" onPress={() => setStep(1)} style={styles.fullButton} />
          </View>
        ) : null}

        {step === 1 ? (
          <View style={styles.formBlock}>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>PUNTO DE PARTIDA</Text>
            <Text style={[styles.title, { color: colors.ink }]}>¿Dónde tienes tu dinero?</Text>
            <Text style={[styles.description, { color: colors.inkMuted }]}>Solo necesitamos tu situación actual. El saldo inicial no se contará como un ingreso.</Text>
            <FormField label="Nombre de la cuenta" value={mainName} onChangeText={setMainName} placeholder="Cuenta principal" autoCapitalize="sentences" />
            <FormField label="Saldo actual" value={mainBalance} onChangeText={setMainBalance} placeholder="1.250,00" keyboardType="decimal-pad" autoFocus />
            {error ? <Text style={[styles.error, { color: colors.negative }]}>{error}</Text> : null}
            <PrimaryButton label="Continuar" icon="arrow-forward-outline" onPress={continueToAccounts} style={styles.fullButton} />
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.formBlock}>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>OPCIONAL</Text>
            <Text style={[styles.title, { color: colors.ink }]}>¿Tienes dinero apartado?</Text>
            <Text style={[styles.description, { color: colors.inkMuted }]}>Puedes añadir una cuenta de ahorro ahora o hacerlo más adelante desde Ajustes.</Text>
            <View style={styles.choiceRow}>
              <ChoiceCard selected={!savingsEnabled} title="Ahora no" subtitle="Lo haré después" onPress={() => setSavingsEnabled(false)} />
              <ChoiceCard selected={savingsEnabled} title="Sí" subtitle="Añadir ahorros" onPress={() => setSavingsEnabled(true)} />
            </View>
            {savingsEnabled ? (
              <View style={styles.savingsForm}>
                <FormField label="Nombre de la cuenta" value={savingsName} onChangeText={setSavingsName} placeholder="Ahorros" />
                <FormField label="Saldo actual" value={savingsBalance} onChangeText={setSavingsBalance} placeholder="4.000,00" keyboardType="decimal-pad" autoFocus />
              </View>
            ) : null}
            {error ? <Text style={[styles.error, { color: colors.negative }]}>{error}</Text> : null}
            <PrimaryButton label="Ver mi dinero" icon="checkmark-outline" onPress={finish} style={styles.fullButton} />
            <Pressable onPress={() => setStep(1)} style={styles.backButton}>
              <Text style={[styles.backText, { color: colors.inkMuted }]}>Volver</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Feature({ icon, text }: { icon: string; text: string }) {
  const colors = useAppColors();
  return (
    <View style={styles.featureRow}>
      <View style={[styles.featureIcon, { backgroundColor: colors.primarySoft }]}><Text style={[styles.featureIconText, { color: colors.primary }]}>{icon}</Text></View>
      <Text style={[styles.featureText, { color: colors.ink }]}>{text}</Text>
    </View>
  );
}

function ChoiceCard({ selected, title, subtitle, onPress }: { selected: boolean; title: string; subtitle: string; onPress: () => void }) {
  const colors = useAppColors();
  return (
    <Pressable onPress={onPress} style={[styles.choiceCard, { backgroundColor: selected ? colors.primarySoft : colors.surface, borderColor: selected ? colors.primary : colors.border }]}>
      <View style={[styles.radio, { borderColor: selected ? colors.primary : colors.inkMuted, backgroundColor: selected ? colors.primary : 'transparent' }]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
      <Text style={[styles.choiceTitle, { color: colors.ink }]}>{title}</Text>
      <Text style={[styles.choiceSubtitle, { color: colors.inkMuted }]}>{subtitle}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxl },
  topRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  logoMark: { alignItems: 'center', backgroundColor: '#173D4B', borderRadius: 13, height: 42, justifyContent: 'center', width: 42 },
  logoText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  stepText: { fontSize: 13, fontWeight: '700' },
  progressTrack: { backgroundColor: '#E2E1DB', borderRadius: 4, height: 5, marginTop: spacing.lg, overflow: 'hidden' },
  progress: { borderRadius: 4, height: 5 },
  heroBlock: { flex: 1, justifyContent: 'center', paddingBottom: spacing.xl, paddingTop: spacing.xxl },
  formBlock: { paddingTop: spacing.xxl },
  eyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 1.6, marginBottom: spacing.md },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -1, lineHeight: 39, maxWidth: 370 },
  description: { fontSize: 16, lineHeight: 24, marginTop: spacing.md, maxWidth: 380 },
  featureList: { borderRadius: radii.md, borderWidth: 1, marginTop: spacing.xl, padding: spacing.md },
  featureRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.xs },
  featureIcon: { alignItems: 'center', borderRadius: radii.sm, height: 34, justifyContent: 'center', width: 34 },
  featureIconText: { fontSize: 11, fontWeight: '800' },
  featureText: { flex: 1, fontSize: 14, fontWeight: '600' },
  fullButton: { marginTop: spacing.lg, width: '100%' },
  error: { fontSize: 13, lineHeight: 19, marginBottom: spacing.sm },
  choiceRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  choiceCard: { borderRadius: radii.md, borderWidth: 1, flex: 1, minHeight: 110, padding: spacing.md },
  radio: { alignItems: 'center', borderRadius: 10, borderWidth: 1.5, height: 20, justifyContent: 'center', marginBottom: spacing.sm, width: 20 },
  radioDot: { backgroundColor: '#FFFFFF', borderRadius: 3, height: 6, width: 6 },
  choiceTitle: { fontSize: 15, fontWeight: '700' },
  choiceSubtitle: { fontSize: 12, marginTop: 4 },
  savingsForm: { marginTop: spacing.lg },
  backButton: { alignItems: 'center', marginTop: spacing.md, padding: spacing.sm },
  backText: { fontSize: 14, fontWeight: '600' },
});
