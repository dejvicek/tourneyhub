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
  LANGUAGE_OPTIONS,
  rememberLanguage,
} from "@/i18n/language";

/**
 * The language dropdown in the header (FR-081): it lists every language in
 * LANGUAGE_OPTIONS, so a new one needs no change here. Without `onChange` it
 * only switches this device (a share-link viewer); the organizer's version
 * passes one that also saves the choice to the account.
 */
export function LanguageSwitch({
  onChange,
}: {
  onChange?: (language: (typeof LANGUAGE_OPTIONS)[number]["code"]) => void;
}) {
  const { t, i18n } = useTranslation();
  const current = isLanguage(i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : undefined;
  const short = LANGUAGE_OPTIONS.find(
    (option) => option.code === current,
  )?.short;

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
        aria-label={t("language.switchLabel")}
        className="h-11 w-auto min-w-11 px-3 text-body-md"
      >
        <SelectValue>{short}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {LANGUAGE_OPTIONS.map(({ code, label }) => (
          <SelectItem key={code} value={code} lang={code}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
