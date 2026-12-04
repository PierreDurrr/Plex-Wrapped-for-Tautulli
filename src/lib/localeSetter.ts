import { t } from "@/lib/i18n";

export function setTranslationLocale(locale: "fr" | "en") {
  if (typeof window !== "undefined") {
    window.localStorage.setItem("locale", locale);
    window.location.reload();
  }
}
