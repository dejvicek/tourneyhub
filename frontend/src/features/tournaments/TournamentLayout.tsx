import { useQuery } from "@tanstack/react-query";
import type { ComponentProps, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { generatePath, Link, NavLink, Outlet, useParams } from "react-router";

import { Button } from "@/components/ui/button";
import { ChevronDownIcon } from "@/components/ui/icons";
import { tournamentQueries } from "@/features/tournaments/api";
import { ShareLinkButton } from "@/features/tournaments/ShareLinkButton";
import { TournamentMenu } from "@/features/tournaments/TournamentMenu";
import { tournamentTabs } from "@/features/tournaments/tournamentViews";
import { useLayout } from "@/hooks/useLayout";
import { useRouteParam } from "@/hooks/useRouteParam";
import { paths } from "@/lib/paths";

/**
 * The frame of one tournament and of its setup wizard (Figma 2–13): back to
 * the list, the tournament's name and the tabs for its format and state.
 * The wizard has no tabs. On a phone it replaces the league's header and
 * bottom bar, which LeagueShell hides here (src/lib/routeHandle.ts).
 */
export function TournamentLayout() {
  const { t } = useTranslation();
  const { tournamentId } = useParams();

  return (
    <div className="space-y-6">
      {tournamentId === undefined ? (
        <TournamentHeader name={t("tournaments.list.newTournament")} />
      ) : (
        <ExistingTournamentHeader tournamentId={tournamentId} />
      )}
      <Outlet />
    </div>
  );
}

function ExistingTournamentHeader({ tournamentId }: { tournamentId: string }) {
  const { t } = useTranslation();
  const leagueId = useRouteParam("leagueId");
  const tournament = useQuery(tournamentQueries.detail(leagueId, tournamentId));
  const tabs =
    tournament.data === undefined ? [] : tournamentTabs(tournament.data);

  return (
    <TournamentHeader
      name={tournament.data?.name}
      goals={
        tournament.data?.state === "in_progress"
          ? { leagueId, tournamentId, value: tournament.data.goals_per_game }
          : null
      }
      backToSetup={
        tournament.data?.state === "in_progress" &&
        tournament.data.rounds.every((round) =>
          round.matches.every((match) => match.outcome === null),
        )
          ? { leagueId, tournamentId }
          : null
      }
      actions={
        <ShareLinkButton leagueId={leagueId} tournamentId={tournamentId} />
      }
    >
      {tabs.length > 0 && (
        <nav
          aria-label={t("tournaments.header.tabs")}
          className="overflow-x-auto"
        >
          <ul className="flex gap-1 border-b">
            {tabs.map((tab) => (
              <li key={tab.path}>
                <NavLink
                  to={generatePath(paths[tab.path], { leagueId, tournamentId })}
                  className="inline-flex min-h-11 items-center border-b-2 border-transparent px-3 text-body-sm font-bold whitespace-nowrap text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
                >
                  {t(`tournaments.tabs.${tab.label}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </TournamentHeader>
  );
}

function TournamentHeader({
  name,
  actions,
  goals = null,
  backToSetup = null,
  children,
}: {
  name: string | undefined;
  /** The icons at the right of the name, before the phone's overflow menu. */
  actions?: ReactNode;
  /** BR-123: goals per game of a running tournament, set from the menu. */
  goals?: ComponentProps<typeof TournamentMenu>["goals"];
  /** FR-036: "Back to setup" while no match has a result (BR-096). */
  backToSetup?: ComponentProps<typeof TournamentMenu>["backToSetup"];
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const layout = useLayout();
  const leagueId = useRouteParam("leagueId");

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon">
          <Link
            to={generatePath(paths.tournaments, { leagueId })}
            aria-label={t("tournaments.header.back")}
          >
            <ChevronDownIcon className="rotate-90" />
          </Link>
        </Button>
        <p className="min-w-0 flex-1 font-display text-display-name break-words">
          {name}
        </p>
        {actions}
        {/* The phone has no league header here, so the menu has the language switch and account. */}
        {(layout === "phone" || goals !== null || backToSetup !== null) && (
          <TournamentMenu
            shell={layout === "phone"}
            goals={goals}
            backToSetup={backToSetup}
          />
        )}
      </div>
      {children}
    </div>
  );
}
