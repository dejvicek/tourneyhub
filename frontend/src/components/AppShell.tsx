import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, Outlet } from "react-router";

import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SiteFooter } from "@/components/SiteFooter";

/**
 * The shell of the pages outside a league: home, login, my leagues, share
 * links, the Privacy page. `account` is the signed-in user's menu, which the
 * route table passes in; it sits next to the language switch, which the route
 * table can replace with the one that saves to the account. The footer links
 * to the Privacy page (FR-101).
 */
export function AppShell({
  account,
  languageSwitch = <LanguageSwitch />,
}: {
  account?: ReactNode;
  languageSwitch?: ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b bg-nav">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center font-display text-display-section"
          >
            {t("app.name")}
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            {languageSwitch}
            {account}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6">
        <Outlet />
      </main>
      <SiteFooter className="mx-auto w-full max-w-3xl" />
    </div>
  );
}
