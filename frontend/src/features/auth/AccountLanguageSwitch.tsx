import { useMatch } from "react-router";

import { LanguageSwitch } from "@/components/LanguageSwitch";
import { paths } from "@/lib/paths";

import { useChangeLanguage } from "./useChangeLanguage";

/**
 * The header's language switch with the organizer's account behind it
 * (FR-081): a choice is saved with PATCH /me (useChangeLanguage). Share-link
 * views have no account (FR-070): their switch is local. The account's
 * language is applied by SessionLanguage, whatever the header shows.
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
  return <LanguageSwitch onChange={useChangeLanguage()} />;
}
