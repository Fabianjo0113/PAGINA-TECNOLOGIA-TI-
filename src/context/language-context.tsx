
"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import { translations, type TranslationKey } from '@/lib/translations';

type Language = 'es' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, ...args: any[]) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const language: Language = 'es'; // Hardcoded to Spanish

  const setLanguage = (lang: Language) => {
    // This function does nothing now, effectively locking the language.
    // This ensures the application will always be in Spanish.
  };

  const t = useCallback((key: TranslationKey, ...args: any[]): string => {
    // The language is always 'es'
    const translation = translations['es'][key] || key;
    if (typeof translation === 'function') {
        return (translation as (...args: any[]) => string)(...args);
    }
    return translation as string;
  }, []); // Language dependency removed


  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
