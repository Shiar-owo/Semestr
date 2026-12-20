import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import esCommon from './locales/es/common.json';

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      es: {
        common: esCommon,
      },
    },
    lng: 'es',
    fallbackLng: 'es',
    defaultNS: 'common',
    ns: ['common'],
    interpolation: {
      escapeValue: false,
    },
  });
}

export default i18n;
