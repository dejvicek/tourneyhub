import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { type Language, rememberLanguage } from "@/i18n/language";

import { authMutations, authQueries } from "./api";

/**
 * Switches the UI language (FR-081). A signed-in organizer's choice is saved
 * to their account with PATCH /me first, and the UI switches once that
 * worked, so the account and the screen never disagree; when it fails,
 * SessionLanguage shows the error. Anyone else (the login, a share link)
 * switches at once, kept on this device.
 */
export function useChangeLanguage(): (language: Language) => void {
  const { i18n } = useTranslation();
  const queryClient = useQueryClient();
  const me = useQuery({ ...authQueries.me(), retry: false });
  const save = useMutation({
    ...authMutations.saveLanguage(queryClient),
    onSuccess: (_user, language) => {
      rememberLanguage(language);
      void i18n.changeLanguage(language);
    },
  });

  return (language) => {
    // A choice made before /me has loaded waits for it, then is saved too.
    const signedIn =
      me.data !== undefined
        ? Promise.resolve(true)
        : me.isPending
          ? queryClient
              .query({ ...authQueries.me(), retry: false, staleTime: "static" })
              .then(
                () => true,
                () => false,
              )
          : Promise.resolve(false);
    void signedIn.then((isSignedIn) => {
      if (isSignedIn) {
        save.mutate(language);
      } else {
        rememberLanguage(language);
        void i18n.changeLanguage(language);
      }
    });
  };
}
