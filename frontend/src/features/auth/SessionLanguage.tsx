import { useMutationState, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useMatch } from "react-router";

import { isLoggedOut } from "@/api/token";
import { isLanguage, rememberLanguage } from "@/i18n/language";
import { paths } from "@/lib/paths";

import { authQueries, SAVE_LANGUAGE_KEY } from "./api";

/**
 * The organizer's language (FR-081), above every screen: once /me has
 * loaded, after login or on load with a session, the language saved on the
 * account is applied, also where there is no header (a phone inside a
 * tournament). It also tells when a choice could not be saved. Share-link
 * views have no account and keep the viewer's own language.
 */
export function SessionLanguage() {
  const publicLeague = useMatch(paths.publicLeague);
  const publicTournament = useMatch(paths.publicTournament);
  const { t, i18n } = useTranslation();
  const outside = publicLeague !== null || publicTournament !== null;
  const me = useQuery({
    ...authQueries.me(),
    enabled: !outside && !isLoggedOut(),
    retry: false,
  });
  const saved = me.data?.language;
  const lastSave = useMutationState({
    filters: { mutationKey: SAVE_LANGUAGE_KEY },
    select: (mutation) => mutation.state.status,
  }).at(-1);

  useEffect(() => {
    if (isLanguage(saved)) {
      rememberLanguage(saved);
      if (i18n.resolvedLanguage !== saved) {
        void i18n.changeLanguage(saved);
      }
    }
  }, [saved, i18n]);

  if (lastSave !== "error") {
    return null;
  }
  return (
    <p
      role="alert"
      className="fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-lg bg-destructive px-4 py-3 text-body-md text-destructive-foreground shadow-md"
    >
      {t("language.saveFailed")}
    </p>
  );
}
