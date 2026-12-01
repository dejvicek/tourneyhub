import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { type Language, rememberLanguage } from "@/i18n/language";

import { authMutations, authQueries } from "./api";

/**
 * Switches the UI language (FR-081). The choice is kept on this device; a
 * signed-in organizer's choice is also saved to their account with
 * PATCH /me, so every device they log in on uses it.
 */
export function useChangeLanguage(): (language: Language) => void {
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();
  const me = useQuery({ ...authQueries.me(), retry: false });
  const save = useMutation(authMutations.saveLanguage(queryClient));
  const signedIn = me.data !== undefined;
  const { mutate } = save;

  return useCallback(
    (language) => {
      rememberLanguage(language);
      void i18n.changeLanguage(language);
      if (signedIn) {
        mutate(language);
      }
    },
    [i18n, signedIn, mutate],
  );
}
