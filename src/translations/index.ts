import type { Language } from '../types';
import { uz, type TranslationKeys } from './uz';
import { ru } from './ru';
import { en } from './en';

export type { TranslationKeys };

export const translations: Record<Language, TranslationKeys> = {
  uz,
  ru,
  en,
};

export function pickLocalized<T extends Record<string, unknown>>(
  row: T,
  fieldBase: string,
  lang: Language
): string {
  const exact = row[`${fieldBase}_${lang}`];
  if (typeof exact === 'string' && exact.trim()) return exact;
  const fallbackUz = row[`${fieldBase}_uz`];
  if (typeof fallbackUz === 'string' && fallbackUz.trim()) return fallbackUz;
  const fallbackEn = row[`${fieldBase}_en`];
  return typeof fallbackEn === 'string' ? fallbackEn : '';
}
