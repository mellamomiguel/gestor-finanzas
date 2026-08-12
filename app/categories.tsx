import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FormField, PrimaryButton } from '@/src/components/ui';
import { useFinance } from '@/src/context/FinanceContext';
import { useAppColors, radii, spacing } from '@/src/ui/theme';

export default function CategoriesScreen() {
  const colors = useAppColors();
  const { categories, addCategory, updateCategory, archiveCategory, restoreCategory } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const active = categories.filter((category) => !category.isArchived);
  const archived = categories.filter((category) => category.isArchived);
  const save = (): void => {
    if (!name.trim()) { Alert.alert('Nombre necesario', 'Escribe un nombre para la categoría.'); return; }
    addCategory({ name: name.trim() });
    setName('');
    setShowForm(false);
  };
  const beginEdit = (id: string, currentName: string): void => { setEditingId(id); setEditingName(currentName); };
  const saveEdit = (): void => { if (editingId && editingName.trim()) { updateCategory(editingId, editingName); setEditingId(null); } };
  return <ScrollView contentContainerStyle={styles.content}><Text style={[styles.title, { color: colors.ink }]}>Categorías</Text><Text style={[styles.subtitle, { color: colors.inkMuted }]}>Organiza tus gastos sin perder velocidad al registrarlos.</Text><View style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>{active.map((category) => <View key={category.id}><View style={[styles.row, { borderBottomColor: colors.border }]}><View style={[styles.icon, { backgroundColor: colors.primarySoft }]}><Ionicons name={(category.icon as React.ComponentProps<typeof Ionicons>['name']) || 'pricetag-outline'} size={18} color={colors.primary} /></View><Text style={[styles.name, { color: colors.ink }]}>{category.name}</Text>{!category.isSystem ? <View style={styles.actions}><Pressable onPress={() => beginEdit(category.id, category.name)}><Text style={[styles.actionText, { color: colors.primary }]}>Editar</Text></Pressable><Pressable onPress={() => Alert.alert('Archivar categoría', 'La categoría seguirá disponible en movimientos antiguos.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Archivar', style: 'destructive', onPress: () => archiveCategory(category.id) }])}><Text style={[styles.actionText, { color: colors.negative }]}>Archivar</Text></Pressable></View> : null}</View>{editingId === category.id ? <View style={styles.inlineEdit}><FormField label="Nombre" value={editingName} onChangeText={setEditingName} /><PrimaryButton label="Guardar" onPress={saveEdit} /><PrimaryButton label="Cancelar" variant="quiet" onPress={() => setEditingId(null)} /></View> : null}</View>)}</View>{showForm ? <View style={[styles.form, { backgroundColor: colors.surface, borderColor: colors.border }]}><FormField label="Nueva categoría" value={name} onChangeText={setName} placeholder="Mascotas" autoFocus /><PrimaryButton label="Crear categoría" icon="checkmark-outline" onPress={save} /><PrimaryButton label="Cancelar" variant="quiet" onPress={() => setShowForm(false)} /></View> : <PrimaryButton label="Añadir categoría" icon="add" onPress={() => setShowForm(true)} style={styles.add} />}{archived.length > 0 ? <View style={styles.archivedBox}><Text style={[styles.archived, { color: colors.inkMuted }]}>Categorías archivadas</Text>{archived.map((category) => <View key={category.id} style={styles.archivedRow}><Text style={[styles.name, { color: colors.inkMuted }]}>{category.name}</Text><Pressable onPress={() => restoreCategory(category.id)}><Text style={[styles.actionText, { color: colors.primary }]}>Restaurar</Text></Pressable></View>)}</View> : null}</ScrollView>;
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
  actions: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  actionText: { fontSize: 12, fontWeight: '700' },
  inlineEdit: { borderBottomColor: '#ddd', borderBottomWidth: 1, paddingBottom: spacing.sm, paddingTop: spacing.sm },
  archivedBox: { marginTop: spacing.lg },
  archivedRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
});
