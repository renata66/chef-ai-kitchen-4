import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

// Map the app's global language code -> BCP-47 tag for the Web Speech API.
const LANG_MAP: Record<string, string> = {
  en: "en-US", it: "it-IT", de: "de-DE", fr: "fr-FR", es: "es-ES",
  pt: "pt-PT", ro: "ro-RO", ru: "ru-RU", pl: "pl-PL", ar: "ar-SA",
  hi: "hi-IN", ur: "ur-PK", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR",
};

function getSpeechRecognition(): any {
  if (Platform.OS !== "web" || typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

/**
 * Web-only, zero-cost dictation via the browser's native Web Speech API.
 * On platforms/browsers without support, `supported` is false so the UI hides the mic.
 */
export function useSpeech(lang: string) {
  const SR = getSpeechRecognition();
  const supported = !!SR;
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  const baseRef = useRef<string>("");

  const stop = useCallback(() => {
    try { recRef.current?.stop(); } catch {}
    setListening(false);
  }, []);

  const start = useCallback((currentText: string, onText: (fullText: string) => void) => {
    if (!supported) return;
    const rec = new SR();
    rec.lang = LANG_MAP[lang] || "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    baseRef.current = currentText && currentText.trim() ? currentText.trim() + " " : "";
    rec.onresult = (e: any) => {
      let transcript = "";
      for (let i = 0; i < e.results.length; i++) transcript += e.results[i][0].transcript;
      onText(baseRef.current + transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    try { rec.start(); setListening(true); } catch { setListening(false); }
  }, [SR, supported, lang]);

  useEffect(() => () => { try { recRef.current?.stop(); } catch {} }, []);

  return { supported, listening, start, stop };
}
