import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Locale = 'id' | 'en'

interface LocaleState {
  locale: Locale
  setLocale: (locale: Locale) => void
}

function normalizeLocale(value: unknown): Locale {
  return value === 'en' ? 'en' : 'id'
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'id',
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: 'banyu-bening-locale',
      version: 1,
      partialize: ({ locale }) => ({ locale }),
      migrate: (persistedState) => ({
        locale: normalizeLocale(
          (persistedState as { locale?: unknown } | undefined)?.locale,
        ),
        setLocale: () => undefined,
      }),
    },
  ),
)
