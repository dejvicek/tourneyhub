import { i18n } from "@/i18n";
import type { Language } from "@/i18n/language";

import { outsideDb } from "./fake/store";

/**
 * Starts the UI in `language`. The signed-in organizer's account is set to
 * it too, because the language saved on the account wins once it is loaded
 * (FR-081).
 */
export async function inLanguage(language: Language): Promise<void> {
  const { accounts, signedInUserId } = outsideDb();
  for (const account of accounts) {
    if (account.user.id === signedInUserId) {
      account.user.language = language;
    }
  }
  await i18n.changeLanguage(language);
}
