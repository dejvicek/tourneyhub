import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, Outlet, useMatches } from "react-router";

import { ApiError } from "@/api/client";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { LeagueNav } from "@/components/LeagueNav";
import { NotFoundPage } from "@/components/NotFoundPage";
import { SiteFooter } from "@/components/SiteFooter";
import { authQueries } from "@/features/auth/api";
import { leagueQueries } from "@/features/leagues/api";
import { CopyShareLink } from "@/features/leagues/CopyShareLink";
import { LeagueSwitcher } from "@/features/leagues/LeagueSwitcher";
import { useSeasonName } from "@/features/leagues/useSeasonName";
import { useLayout } from "@/hooks/useLayout";
import { useRouteParam } from "@/hooks/useRouteParam";
import { paths } from "@/lib/paths";
import { hidesLeagueChrome } from "@/lib/routeHandle";
import { cn } from "@/lib/utils";

/**
 * The organizer's shell inside a league (Figma: app shell). Phone: the league
 * and season on top, a bottom bar with the four sections. Tablet: the same
 * header with tabs. Desktop: a sidebar with the league switcher, the
 * sections, "Copy share link" and the user. The language switch stays in the
 * header, as everywhere else. Inside a tournament the phone shows neither
 * the header nor the bottom bar; the tournament's own header takes their
 * place (TournamentLayout). Every layout ends with the footer and its link
 * to the Privacy page (FR-101).
 *
 * `account` is the signed-in user's menu, which the route table passes in:
 * in the sidebar's user area on a desktop, in the header on a phone or
 * tablet.
 */
export function LeagueShell({
  account,
  languageSwitch = <LanguageSwitch />,
}: {
  account?: ReactNode;
  languageSwitch?: ReactNode;
}) {
  const { t } = useTranslation();
  const layout = useLayout();
  const inTournament = hidesLeagueChrome(useMatches());
  const leagueId = useRouteParam("leagueId");
  const seasonName = useSeasonName();
  const league = useQuery(leagueQueries.detail(leagueId));
  const seasons = useQuery(leagueQueries.seasons(leagueId));
  const active = seasons.data?.find((season) => season.state === "active");
  const leagueName = league.data?.name;
  const activeName = active === undefined ? undefined : seasonName(active);

  // An unknown league: say so, rather than wait for data that never comes.
  if (league.error instanceof ApiError && league.error.status === 404) {
    return (
      <div className="flex min-h-dvh flex-col">
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
          <NotFoundPage />
        </main>
        <SiteFooter className="mx-auto w-full max-w-3xl" />
      </div>
    );
  }

  if (layout === "desktop") {
    return (
      <div className="flex min-h-dvh">
        <header className="sticky top-0 flex h-dvh w-72 shrink-0 flex-col gap-6 border-r border-sidebar-border bg-sidebar p-4 text-sidebar-foreground">
          <div className="flex items-center justify-between gap-2">
            <Link
              to={paths.home}
              className="inline-flex min-h-11 items-center font-display text-display-section"
            >
              {t("app.name")}
            </Link>
            {languageSwitch}
          </div>
          <LeagueSwitcher
            leagueId={leagueId}
            className="w-full rounded-lg border border-sidebar-border px-3 py-2 hover:bg-sidebar-accent"
          >
            <span className="block text-body-md font-bold">{leagueName}</span>
            <span className="block text-caption text-muted-foreground">
              {activeName}
            </span>
            <span className="block text-caption text-muted-foreground">
              {t("shell.switchLeague")}
            </span>
          </LeagueSwitcher>
          <LeagueNav leagueId={leagueId} variant="sidebar" />
          <div className="mt-auto space-y-3">
            <CopyShareLink leagueId={leagueId} />
            {account ?? <UserName />}
          </div>
        </header>
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1 space-y-6 px-8 py-6">
            <Outlet />
          </main>
          <SiteFooter className="px-8" />
        </div>
      </div>
    );
  }

  const headerTitle =
    leagueName !== undefined && activeName !== undefined
      ? t("shell.leagueContext", { league: leagueName, season: activeName })
      : t("app.name");
  const phoneInTournament = layout === "phone" && inTournament;
  const bottomBar = layout === "phone" && !inTournament;

  return (
    <div className="flex min-h-dvh flex-col">
      {!phoneInTournament && (
        <header className="border-b bg-nav">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <LeagueSwitcher
              leagueId={leagueId}
              className="min-w-0 flex-1 font-display text-display-section"
            >
              <span className="block truncate" title={headerTitle}>
                {headerTitle}
              </span>
              <span className="sr-only">{t("shell.switchLeague")}</span>
            </LeagueSwitcher>
            <div className="flex shrink-0 items-center gap-2">
              {languageSwitch}
              {account}
            </div>
          </div>
          {layout === "tablet" && (
            <LeagueNav leagueId={leagueId} variant="tabs" />
          )}
        </header>
      )}
      <main className="flex-1 space-y-6 px-4 py-6">
        <Outlet />
      </main>
      {/* The bottom bar is fixed: the footer keeps clear of it. */}
      <SiteFooter
        className={cn(
          bottomBar &&
            "pb-[calc(var(--spacing-bottom-bar)+env(safe-area-inset-bottom)+0.5rem)]",
        )}
      />
      {bottomBar && <LeagueNav leagueId={leagueId} variant="bottom" />}
    </div>
  );
}

function UserName() {
  const { t } = useTranslation();
  const me = useQuery(authQueries.me());

  if (me.data === undefined) {
    return null;
  }
  return (
    <p className="text-caption text-muted-foreground">
      {t("shell.signedInAs", { name: me.data.display_name })}
    </p>
  );
}
