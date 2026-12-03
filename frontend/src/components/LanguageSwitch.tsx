import { useTranslation } from "react-i18next";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  isLanguage,
  type Language,
  LANGUAGES,
  rememberLanguage,
} from "@/i18n/language";

/**
 * The language dropdown in the header (FR-081): it lists every language in
 * LANGUAGES, so a new one needs no change here. Without `onChange` it
 * only switches this device (a share-link viewer); the organizer's version
 * passes one that also saves the choice to the account. The accessible name
 * starts with the visible text ("EN, Language"), as WCAG 2.5.3 asks.
 */
export function LanguageSwitch({
  onChange,
}: {
  onChange?: (language: Language) => void;
}) {
  const { t, i18n } = useTranslation();
  const current = isLanguage(i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : undefined;

  return (
    <Select
      value={current}
      onValueChange={(language) => {
        if (!isLanguage(language)) {
          return;
        }
        if (onChange) {
          onChange(language);
        } else {
          rememberLanguage(language);
          void i18n.changeLanguage(language);
        }
      }}
    >
      <SelectTrigger
        aria-label={
          current === undefined
            ? t("language.switchLabel")
            : `${t(`language.${current}.short`)}, ${t("language.switchLabel")}`
        }
        className="h-11 w-auto min-w-11 px-3 text-body-md"
      >
        <SelectValue>
          {current === undefined ? undefined : t(`language.${current}.short`)}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {LANGUAGES.map((code) => (
          <SelectItem key={code} value={code} lang={code}>
            {t(`language.${code}.name`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
