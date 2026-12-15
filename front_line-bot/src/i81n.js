import i18n from 'i18next'
import { initReactI18next } from "react-i18next";
import LanguageDetector from 'i18next-browser-languagedetector'

i18n.use(LanguageDetector).use(initReactI18next).init({
    // debug: true,
    fallbackLng: "en",
    // lng: 'en',
    // This instance only keeps the chosen language (public page, language switch). Each panel has its
    // own translations (components/owner|back/Language), so none are bundled here.
    resources: {},
})