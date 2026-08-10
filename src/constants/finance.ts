import { CategoryDraft } from '@/src/types/finance';

export const DEFAULT_CATEGORIES: CategoryDraft[] = [
  { name: 'Restaurantes', icon: 'restaurant-outline' },
  { name: 'Supermercado', icon: 'cart-outline' },
  { name: 'Transporte', icon: 'bus-outline' },
  { name: 'Gasolina', icon: 'car-outline' },
  { name: 'Ocio', icon: 'game-controller-outline' },
  { name: 'Suscripciones', icon: 'repeat-outline' },
  { name: 'Vivienda', icon: 'home-outline' },
  { name: 'Estudios', icon: 'school-outline' },
  { name: 'Salud', icon: 'medkit-outline' },
  { name: 'Viajes', icon: 'airplane-outline' },
  { name: 'Compras', icon: 'bag-outline' },
  { name: 'Regalos', icon: 'gift-outline' },
  { name: 'Otros', icon: 'ellipsis-horizontal-outline' },
];

export const APP_CURRENCY = 'EUR';

export const TRANSACTION_LABELS = {
  income: 'Ingreso',
  expense: 'Gasto',
  salary: 'Nómina',
  investment: 'Inversión',
  transfer: 'Transferencia',
} as const;
