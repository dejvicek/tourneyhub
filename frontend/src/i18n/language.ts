// The viewer's language (ADR-003, FR-081): their own choice, kept in
// localStorage, else the browser's language if it is English or Czech,
// else English. An organizer's language comes from their account.

/**
 * The one list of available languages (FR-081, RM-30): the i18n setup, the
 * browser-language detection and the language switch all read it. A new
 * language is one more row here, plus its texts in locales/.
 */
export const LANGUAGE_OPTIONS = [
  { code: "en", short: "EN", label: "English" },
  { code: "cs", short: "CS", label: "Čeština" },
] as const;
export type Language = (typeof LANGUAGE_OPTIONS)[number]["code"];
export const LANGUAGES: readonly Language[] = LANGUAGE_OPTIONS.map(
  (option) => option.code,
);

export const DEFAULT_LANGUAGE: Language = "en";
export const LANGUAGE_STORAGE_KEY = "tourneyhub.language";

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

export function pickLanguage(
  stored: string | null,
  browserLanguage: string | undefined,
): Language {
  if (isLanguage(stored)) {
    return stored;
  }
  const primary = browserLanguage?.split("-")[0]?.toLowerCase();
  return isLanguage(primary) ? primary : DEFAULT_LANGUAGE;
}

export function initialLanguage(): Language {
  return pickLanguage(readStoredLanguage(), navigator.language);
}

export function rememberLanguage(language: Language): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Storage can be blocked (private browsing, disabled site data); the
    // choice then lasts until the page is reloaded.
  }
}

function readStoredLanguage(): string | null {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
}
