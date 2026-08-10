import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FormField, PrimaryButton } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

export default function CategoriesScreen() {
  const colors = useAppColors();
  const { categories, addCategory, archiveCategory } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const active = categories.filter((category) => !category.isArchived);
  const archived = categories.filter((category) => category.isArchived);
  const save = (): void => {
    if (!name.trim()) { Alert.alert('Nombre necesario', 'Escribe un nombre para la categoría.'); return; }
    addCategory({ name: name.trim() });
    setName('');
    setShowForm(false);
  };
  return <ScrollView contentContainerStyle={styles.content}><Text style={[styles.title, { color: colors.ink }]}>Categorías</Text><Text style={[styles.subtitle, { color: colors.inkMuted }]}>Organiza tus gastos sin perder velocidad al registrarlos.</Text><View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>{active.map((category) => <View key={category.id} style={[styles.row, { borderBottomColor: colors.border }]}><View style={[styles.icon, { backgroundColor: colors.primarySoft }]}><Ionicons name={(category.icon as React.ComponentProps<typeof Ionicons>['name']) || 'pricetag-outline'} size={18} color={colors.primary} /></View><Text style={[styles.name, { color: colors.ink }]}>{category.name}</Text>{!category.isSystem ? <Pressable onPress={() => Alert.alert('Archivar categoría', 'La categoría seguirá disponible en movimientos antiguos.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Archivar', style: 'destructive', onPress: () => archiveCategory(category.id) }])}><Ionicons name="ellipsis-horizontal" size={20} color={colors.inkMuted} /></Pressable> : null}</View>)}</View>{showForm ? <View style={[styles.form, { backgroundColor: colors.surface, borderColor: colors.border }]}><FormField label="Nueva categoría" value={name} onChangeText={setName} placeholder="Mascotas" autoFocus /><PrimaryButton label="Crear categoría" icon="checkmark-outline" onPress={save} /><PrimaryButton label="Cancelar" variant="quiet" onPress={() => setShowForm(false)} /></View> : <PrimaryButton label="Añadir categoría" icon="add" onPress={() => setShowForm(true)} style={styles.add} />}{archived.length > 0 ? <Text style={[styles.archived, { color: colors.inkMuted }]}>Hay {archived.length} categorías archivadas que conservan su histórico.</Text> : null}</ScrollView>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, paddingBottom: 50 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6, marginTop: spacing.sm },
  subtitle: { fontSize: 14, lineHeight: 20, marginBottom: spacing.lg, marginTop: 5 },
  list: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: spacing.md },
  row: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', gap: spacing.sm, minHeight: 58 },
  icon: { alignItems: 'center', borderRadius: radii.sm, height: 34, justifyContent: 'center', width: 34 },
  name: { flex: 1, fontSize: 14, fontWeight: '600' },
  form: { borderRadius: radii.md, borderWidth: 1, marginTop: spacing.md, padding: spacing.md },
  add: { marginTop: spacing.md },
  archived: { fontSize: 12, lineHeight: 18, marginTop: spacing.lg },
});
