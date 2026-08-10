import { APP_CURRENCY } from '@/src/constants/finance';

const currencyFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: APP_CURRENCY,
});

const numberFormatter = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function parseMoneyInput(value: string): number | null {
  const raw = value.trim().replace(/\s/g, '').replace('€', '');
  if (!raw || !/^\d[\d.,]*$/.test(raw)) {
    return null;
  }

  const commaIndex = raw.lastIndexOf(',');
  const dotIndex = raw.lastIndexOf('.');
  const separatorIndex = Math.max(commaIndex, dotIndex);
  const separatorCount = (raw.match(/[.,]/g) ?? []).length;

  let whole = raw;
  let fraction = '';
  if (separatorIndex >= 0) {
    const suffix = raw.slice(separatorIndex + 1);
    const isThousandsSeparator = separatorCount === 1 && dotIndex === separatorIndex && suffix.length === 3;
    if (!isThousandsSeparator) {
      whole = raw.slice(0, separatorIndex);
      fraction = suffix;
    }
  }

  whole = whole.replace(/[.,]/g, '');
  fraction = fraction.replace(/[.,]/g, '');
  if (!whole || fraction.length > 2) {
    return null;
  }

  const wholeCents = Number(whole) * 100;
  const fractionCents = Number(fraction.padEnd(2, '0'));
  const cents = wholeCents + fractionCents;
  return Number.isSafeInteger(cents) ? cents : null;
}

export function formatMoney(cents: number): string {
  return currencyFormatter.format(cents / 100);
}

export function formatNumber(cents: number): string {
  return numberFormatter.format(cents / 100);
}

export function formatSignedMoney(cents: number): string {
  if (cents === 0) {
    return formatMoney(0);
  }
  return `${cents > 0 ? '+' : '-'}${formatMoney(Math.abs(cents))}`;
}

export function centsToInput(cents: number): string {
  const absolute = Math.abs(cents);
  const whole = Math.floor(absolute / 100);
  const fraction = String(absolute % 100).padStart(2, '0');
  return `${whole},${fraction}`;
}
