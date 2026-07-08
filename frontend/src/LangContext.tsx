import React, { createContext, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import * as Localization from "expo-localization";
import { storage } from "@/src/utils/storage";
import { LANGS, makeT, isRTL } from "@/src/i18n";

type Ctx = {
  lang: string;
  setLang: (l: string) => void;
  t: (k: string) => string;
  rtl: boolean;
};

const LanguageContext = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => k, rtl: false });

export const useLang = () => useContext(LanguageContext);

const supported = LANGS.map((l) => l.code);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState("en");

  useEffect(() => {
    (async () => {
      const saved = await storage.getItem<string>("lang", "");
      if (saved && supported.includes(saved)) {
        setLangState(saved);
        return;
      }
      const device = Localization.getLocales?.()[0]?.languageCode || "en";
      if (supported.includes(device)) setLangState(device);
    })();
  }, []);

  const setLang = (l: string) => {
    setLangState(l);
    storage.setItem("lang", l);
  };

  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      document.documentElement.dir = isRTL(lang) ? "rtl" : "ltr";
      document.documentElement.lang = lang;
    }
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: makeT(lang), rtl: isRTL(lang) }}>
      {children}
    </LanguageContext.Provider>
  );
}
