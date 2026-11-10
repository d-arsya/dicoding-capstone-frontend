import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import enCommon from '#/locales/en/common.json'
import idCommon from '#/locales/id/common.json'

export const localeResources = {
  id: { common: idCommon },
  en: { common: enCommon },
} as const

void i18n.use(initReactI18next).init({
  resources: localeResources,
  lng: 'id',
  fallbackLng: 'id',
  defaultNS: 'common',
  ns: ['common'],
  interpolation: { escapeValue: false },
})

export { i18n }
