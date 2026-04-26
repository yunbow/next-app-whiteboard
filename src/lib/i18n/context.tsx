"use client";

import {
  createContext,
  useCallback,
  useSyncExternalStore,
  useState,
  type ReactNode,
} from "react";
import {
  type Locale,
  LOCALE_COOKIE_NAME,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
} from "./types";

type LocaleContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

export const LocaleContext = createContext<LocaleContextType | undefined>(
  undefined
);

function getLocaleFromCookie(): Locale {
  if (typeof document === "undefined") {
    return DEFAULT_LOCALE;
  }

  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split("=");
    if (name === LOCALE_COOKIE_NAME && SUPPORTED_LOCALES.includes(value as Locale)) {
      return value as Locale;
    }
  }

  return DEFAULT_LOCALE;
}

// useSyncExternalStore用のsubscribe（cookieは外部からは変更されないので空実装）
const emptySubscribe = () => () => {};
const getServerSnapshot = () => DEFAULT_LOCALE;

type LocaleProviderProps = {
  children: ReactNode;
  initialLocale?: Locale;
};

export function LocaleProvider({ children, initialLocale }: LocaleProviderProps) {
  // Cookie由来のlocaleを取得（ハイドレーション対応）
  const cookieLocale = useSyncExternalStore(
    emptySubscribe,
    getLocaleFromCookie,
    getServerSnapshot
  );

  const [locale, setLocaleState] = useState<Locale>(
    initialLocale ?? cookieLocale
  );

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    // Cookie: 1年間有効
    document.cookie = `${LOCALE_COOKIE_NAME}=${newLocale};path=/;max-age=31536000;samesite=lax`;
    // HTML lang属性を更新
    document.documentElement.lang = newLocale;
  }, []);

  const value = {
    locale,
    setLocale,
  };

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}
