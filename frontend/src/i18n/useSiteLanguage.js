import { useEffect, useState } from "react";

// The public site switches language through the Google Translate widget
// (see components/GoogleTranslate.jsx), which keeps the app's own i18n
// context on "en". Content that ships its own official translations reads
// the visitor's chosen language from here instead.
export const SITE_LANGUAGE_EVENT = "ceypetco:language";
const SUPPORTED = new Set(["en", "si", "ta"]);

export const readSiteLanguage = () => {
  if (typeof window === "undefined") return "en";
  if (SUPPORTED.has(window.__ceypetcoLanguage)) return window.__ceypetcoLanguage;
  const cookie = document.cookie.split("; ").find((item) => item.startsWith("googtrans="));
  if (cookie) {
    try {
      const code = decodeURIComponent(cookie.slice("googtrans=".length)).split("/").at(-1);
      if (SUPPORTED.has(code)) return code;
    } catch {
      // Ignore malformed cookies.
    }
  }
  const saved = localStorage.getItem("ceypetco_google_language");
  return SUPPORTED.has(saved) ? saved : "en";
};

export const announceSiteLanguage = (language) => {
  if (!SUPPORTED.has(language)) return;
  window.__ceypetcoLanguage = language;
  window.dispatchEvent(new CustomEvent(SITE_LANGUAGE_EVENT, { detail: language }));
};

export default function useSiteLanguage() {
  const [language, setLanguage] = useState(readSiteLanguage);
  useEffect(() => {
    const handle = (event) => setLanguage(SUPPORTED.has(event.detail) ? event.detail : readSiteLanguage());
    window.addEventListener(SITE_LANGUAGE_EVENT, handle);
    setLanguage(readSiteLanguage());
    return () => window.removeEventListener(SITE_LANGUAGE_EVENT, handle);
  }, []);
  return language;
}
