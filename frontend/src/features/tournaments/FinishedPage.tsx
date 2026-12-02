import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { generatePath, Link } from "react-router";

import { DocumentTitle } from "@/components/DocumentTitle";
import { Button } from "@/components/ui/button";
import { finalsQueries, type PlaceData } from "@/features/finals/api";
import { leagueQueries } from "@/features/leagues/api";
import { CopyShareLink } from "@/features/leagues/CopyShareLink";
import { useSeasonName } from "@/features/leagues/useSeasonName";
import { tournamentQueries } from "@/features/tournaments/api";
import { useLayout } from "@/hooks/useLayout";
import { useRouteParam } from "@/hooks/useRouteParam";
import { paths } from "@/lib/paths";

import { localDate, useRoster } from "./finals/names";
import { Notice } from "./finals/Notice";
import { pairPlaces, useGroupName } from "./finals/placePairs";
import { PlaceRows } from "./finals/PlaceRows";
import { ScreenHeader } from "./finals/ScreenHeader";
import { LoadError, Loading } from "./finals/StateMessage";

/** Screen 10: a finished tournament (BR-100–BR-104, BR-110, BR-111). */
export function FinishedPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <DocumentTitle screen={t("finals.finished.title")} />
      <ScreenHeader title={t("finals.finished.title")} />
      <FinishedContent />
    </div>
  );
}

function FinishedContent() {
  const { t, i18n } = useTranslation();
  const layout = useLayout();
  const leagueId = useRouteParam("leagueId");
  const tournamentId = useRouteParam("tournamentId");
  const tournament = useQuery(tournamentQueries.detail(leagueId, tournamentId));
  const places = useQuery(finalsQueries.places(leagueId, tournamentId));
  const effect = useQuery(finalsQueries.seasonEffect(leagueId, tournamentId));
  const seasons = useQuery(leagueQueries.seasons(leagueId));
  const seasonName = useSeasonName();
  const roster = useRoster(leagueId, tournament.data?.entries);
  const groupName = useGroupName(roster.entry);

  if (tournament.isError || places.isError) {
    return (
      <LoadError
        onRetry={() => {
          void tournament.refetch();
          void places.refetch();
        }}
      />
    );
  }
  const data = tournament.data;
  const result = places.data;
  if (data === undefined || result === undefined) {
    return <Loading />;
  }
  if (!result.complete) {
    return (
      <div className="space-y-4">
        <Notice tone="info" title={t("finals.common.notReady")} />
        <Button asChild>
          <Link to={generatePath(paths.tournament, { leagueId, tournamentId })}>
            {data.name}
          </Link>
        </Button>
      </div>
    );
  }

  const season = seasons.data?.find((s) => s.id === data.season_id);
  const entryOf = (entryId: string) =>
    data.entries.find((e) => e.id === entryId);
  const isPair = (row: PlaceData) =>
    row.reason.partner_entry_id !== null ||
    (entryOf(row.entry_id)?.player_ids.length ?? 1) > 1;
  const winners = pairPlaces(result.rows).filter((group) => group.place === 1);
  const first = winners[0]?.first;
  const points = season?.placement_points ?? [];
  const list = new Intl.ListFormat(i18n.resolvedLanguage, {
    style: "short",
    type: "unit",
  });
  const playerNames = roster.player;

  const wonFinal = (reason: PlaceData["reason"]): string => {
    const score =
      reason.score === null
        ? ""
        : `${String(reason.score[0])}:${String(reason.score[1])}`;
    // Lord have mercy has no single opponent (BR-145): say only the score.
    if (reason.opponent_entry_id === null) {
      return score === ""
        ? t("finals.finished.reason.won_final_noscore")
        : t("finals.finished.wonFinalScore", { score });
    }
    return t("finals.finished.wonFinal", {
      score,
      opponent: roster.entry(reason.opponent_entry_id),
    });
  };

  // BR-151: a replacement among the winners earns points of their own.
  const winnerRows = winners.flatMap((group) => group.rows);
  const samePoints = winnerRows.every(
    (row) => row.points_per_player === first?.points_per_player,
  );
  const earn =
    first === undefined
      ? null
      : !samePoints
        ? winnerRows
            .map((row) =>
              t("finals.finished.reason.named", {
                name: roster.entry(row.entry_id),
                reason: t("finals.finished.earnsOwn", {
                  count: row.points_per_player,
                }),
              }),
            )
            .join(" ")
        : isPair(first)
          ? t("finals.finished.earnsEach", { count: first.points_per_player })
          : t("finals.finished.earnsOwn", { count: first.points_per_player });
  const how =
    first === undefined
      ? null
      : first.reason.kind === "won_final"
        ? wonFinal(first.reason)
        : t("finals.finished.wonStandings");

  // BR-110: places from the group phase next to knockout places mean a
  // knockout followed the group phase, and those who did not qualify earn 0.
  const hasNonQualifiers =
    result.rows.some((row) => row.reason.kind === "group_place") &&
    result.rows.some((row) => row.reason.kind !== "group_place");

  const placesSection = (
    <section aria-labelledby="final-places" className="space-y-3">
      <h2 id="final-places" className="font-display text-display-section">
        {t("finals.finished.places")}
      </h2>
      <PlaceRows
        rows={result.rows}
        entryName={(entryId) => roster.entry(entryId)}
        isPair={isPair}
      />
      <p className="text-caption text-muted-foreground">
        {t("finals.finished.pointsNote", {
          points: list.format(points.map(String)),
        })}
        {hasNonQualifiers
          ? ` ${t("finals.finished.pointsNoteNonQualifiers")}`
          : null}
      </p>
    </section>
  );

  const seasonTitle = t("finals.finished.seasonTitle", {
    season: season === undefined ? "" : seasonName(season),
  });
  // The places do not wait for the season's effect: it has its own state.
  let seasonBody: ReactNode;
  if (effect.isError) {
    seasonBody = <LoadError onRetry={() => void effect.refetch()} />;
  } else if (effect.data === undefined) {
    seasonBody = <Loading />;
  } else {
    const standings = effect.data;
    const shown = standings.slice(0, 6);
    seasonBody = (
      <>
        <p className="text-body-sm text-muted-foreground">
          {t("finals.finished.seasonLead", {
            shown: shown.length,
            total: standings.length,
          })}
        </p>
        <ol
          aria-label={t("finals.finished.seasonList")}
          className="divide-y divide-border border-t border-b border-border"
        >
          {shown.map((row) => {
            const moved =
              row.previous_place === null ? 0 : row.previous_place - row.place;
            const earned = row.earned;
            const change =
              earned === 0 && moved === 0
                ? ""
                : moved > 0
                  ? t("finals.finished.changeUp", {
                      points: t("finals.finished.changePoints", {
                        points: earned,
                      }),
                      count: moved,
                    })
                  : moved < 0
                    ? t("finals.finished.changeDown", {
                        points: t("finals.finished.changePoints", {
                          points: earned,
                        }),
                        count: -moved,
                      })
                    : t("finals.finished.changePoints", { points: earned });
            return (
              <li
                key={row.player_id}
                className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto_3rem] items-center gap-x-3 py-2.5"
              >
                <span className="font-display text-score-m">{row.place}</span>
                <span className="text-body-md font-bold">
                  {playerNames(row.player_id)}
                </span>
                <span className="text-body-sm text-muted-foreground">
                  {change}
                </span>
                <span className="text-end font-display text-score-l">
                  {row.points}
                </span>
              </li>
            );
          })}
        </ol>
      </>
    );
  }

  const seasonSection = (
    <section aria-labelledby="season-after" className="space-y-3">
      <h2 id="season-after" className="font-display text-display-section">
        {seasonTitle}
      </h2>
      {seasonBody}
      <Link
        to={generatePath(paths.seasonStandings, { leagueId })}
        className="inline-flex min-h-11 items-center text-body-md font-bold text-primary underline underline-offset-4"
      >
        {t("finals.finished.seasonFull")}
      </Link>
    </section>
  );

  return (
    <div className="space-y-6">
      <p className="text-body-md text-muted-foreground">
        {t("finals.common.date", { date: localDate(data.date) })}
      </p>
      <section
        aria-labelledby="winners"
        className="space-y-1 rounded-lg border border-border-surface bg-card p-4 text-card-foreground"
      >
        <h2
          id="winners"
          className="text-caption font-bold text-muted-foreground"
        >
          {t("finals.finished.winners")}
        </h2>
        {winners.map((group) => (
          <p
            key={group.entryIds.join()}
            className="font-display text-display-name break-words"
          >
            {groupName(group.entryIds)}
          </p>
        ))}
        <p className="text-body-md">{how}</p>
        <p className="text-body-md">{earn}</p>
      </section>
      {layout === "desktop" ? (
        <div className="grid grid-cols-2 gap-8">
          {placesSection}
          {seasonSection}
        </div>
      ) : (
        <>
          {placesSection}
          {seasonSection}
        </>
      )}
      <div className="max-w-sm space-y-3">
        <CopyShareLink leagueId={leagueId} />
        <Link
          to={generatePath(paths.tournaments, { leagueId })}
          className="inline-flex min-h-11 items-center text-body-md font-bold underline underline-offset-4"
        >
          {t("finals.common.backToTournaments")}
        </Link>
      </div>
      <p className="text-body-sm text-muted-foreground">
        {t("finals.finished.reopenNote")}
      </p>
    </div>
  );
}
