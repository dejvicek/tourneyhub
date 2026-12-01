import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useMatch } from "react-router";

import { LanguageSwitch } from "@/components/LanguageSwitch";
import { isLanguage, rememberLanguage } from "@/i18n/language";
import { paths } from "@/lib/paths";

import { authQueries } from "./api";
import { useChangeLanguage } from "./useChangeLanguage";

/**
 * The header's language switch with the organizer's account behind it
 * (FR-081): the language saved to the account is applied once it is known,
 * after login or on load with a session, and a choice is saved with
 * PATCH /me. Share-link views have no account (FR-070): their switch is local.
 */
export function AccountLanguageSwitch() {
  const publicLeague = useMatch(paths.publicLeague);
  const publicTournament = useMatch(paths.publicTournament);

  if (publicLeague !== null || publicTournament !== null) {
    return <LanguageSwitch />;
  }
  return <SessionLanguageSwitch />;
}

function SessionLanguageSwitch() {
  const { i18n } = useTranslation();
  const me = useQuery({ ...authQueries.me(), retry: false });
  const changeLanguage = useChangeLanguage();
  const saved = me.data?.language;

  useEffect(() => {
    if (isLanguage(saved)) {
      rememberLanguage(saved);
      if (i18n.resolvedLanguage !== saved) {
        void i18n.changeLanguage(saved);
      }
    }
  }, [saved, i18n]);

  return <LanguageSwitch onChange={changeLanguage} />;
}
